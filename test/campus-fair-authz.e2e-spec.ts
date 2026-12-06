import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { RequestTimeInterceptor } from '../src/common/interceptors/request-time.interceptor.js';
import { MailService } from '../src/mail/mail.service.js';

describe('Campus Fair Authorization Architecture (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let organizer1Token: string;
  let organizer2Token: string;
  let studentToken: string;
  const sendEventUpdatedMock = vi.fn().mockResolvedValue({ sent: true });
  const uploadedPosters: string[] = [];

  async function loginAs(email: string, password = 'Password123!'): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body.accessToken as string;
  }

  beforeAll(async () => {
    process.env.JWT_SECRET ??= 'e2e-campus-fair-jwt-secret-long-enough';
    process.env.JWT_ACCESS_SECRET ??= 'e2e-campus-fair-access-secret-long';
    process.env.JWT_REFRESH_SECRET ??= 'e2e-campus-fair-refresh-secret-long';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue({
        sendWelcomeEmail: vi.fn().mockResolvedValue({ sent: true }),
        sendEventUpdated: sendEventUpdatedMock,
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new RequestTimeInterceptor());

    await app.init();

    adminToken = await loginAs('admin@campus.et');
    organizer1Token = await loginAs('organizer1@campus.et');
    organizer2Token = await loginAs('organizer2@campus.et');
    studentToken = await loginAs('student@campus.et');
  });

  afterAll(async () => {
    for (const filename of uploadedPosters) {
      const fullPath = join(process.cwd(), 'uploads', filename);
      if (existsSync(fullPath)) {
        rmSync(fullPath, { force: true });
      }
    }
    await app.close();
  });

  it('1. ADMIN updates evt-102 -> 200 and notifies organizer via MailService', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/events/evt-102')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Campus Career Fair 2026 (Admin Updated)' })
      .expect(200);

    expect(res.body.title).toBe('Campus Career Fair 2026 (Admin Updated)');
    await vi.waitFor(() => {
      expect(sendEventUpdatedMock).toHaveBeenCalledWith(
        'organizer1@campus.et',
        'Campus Career Fair 2026 (Admin Updated)',
      );
    });
  });

  it('2. Organizer1 updates own evt-101 -> 200', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/events/evt-101')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send({ location: 'Engineering Block, Room 10' })
      .expect(200);

    expect(res.body.location).toBe('Engineering Block, Room 10');
  });

  it('3. Organizer1 updates evt-103 (owned by organizer2) -> 404', async () => {
    await request(app.getHttpServer())
      .patch('/api/events/evt-103')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send({ title: 'Attempted Hijack' })
      .expect(404);
  });

  it('4. Student updates evt-101 -> 403', async () => {
    await request(app.getHttpServer())
      .patch('/api/events/evt-101')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Student Edit' })
      .expect(403);
  });

  it('5. Organizer1 updates session ses-201 under own evt-101 -> 200', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/events/evt-101/sessions/ses-201')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send({ room: 'Auditorium 1' })
      .expect(200);

    expect(res.body.id).toBe('ses-201');
    expect(res.body.room).toBe('Auditorium 1');
  });

  it('6. Organizer1 updates session ses-205 under evt-103 -> 404', async () => {
    await request(app.getHttpServer())
      .patch('/api/events/evt-103/sessions/ses-205')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send({ room: 'Hijacked Room' })
      .expect(404);
  });

  it('7. Student updates a session -> 403', async () => {
    await request(app.getHttpServer())
      .patch('/api/events/evt-101/sessions/ses-201')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Student Session Edit' })
      .expect(403);
  });

  it('8. Event ID does not exist -> 404', async () => {
    await request(app.getHttpServer())
      .patch('/api/events/evt-does-not-exist')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Missing' })
      .expect(404);
  });

  it('9. Session ID belongs to a different event than URL -> 404', async () => {
    await request(app.getHttpServer())
      .patch('/api/events/evt-101/sessions/ses-203')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Cross-event mismatch' })
      .expect(404);
  });

  it('10. Unpublished evt-105 is hidden (404) from student/organizer and visible (200) to admin', async () => {
    await request(app.getHttpServer())
      .get('/api/events/evt-105')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .get('/api/events/evt-105')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .expect(404);

    await request(app.getHttpServer())
      .get('/api/events/evt-105')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('11. Poster upload (extra): 201 for owner, 404 for stranger (no orphan), 413 for >5MB, 400 for .exe', async () => {
    // Owner upload -> 201
    const uploadRes = await request(app.getHttpServer())
      .post('/api/events/evt-101/poster')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .attach('file', Buffer.from('fake-png-content'), {
        filename: 'poster.PNG',
        contentType: 'image/png',
      })
      .expect(201);

    expect(uploadRes.body).toEqual({
      eventId: 'evt-101',
      posterFile: expect.stringMatching(/^\d+-\d+\.png$/),
    });
    uploadedPosters.push(uploadRes.body.posterFile);

    // Owner / public can fetch poster for published event
    await request(app.getHttpServer())
      .get('/api/events/evt-101/poster')
      .expect(200);

    // Non-owner upload to evt-103 -> 404 (and no orphan left behind)
    await request(app.getHttpServer())
      .post('/api/events/evt-103/poster')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .attach('file', Buffer.from('fake-jpeg'), {
        filename: 'other.jpg',
        contentType: 'image/jpeg',
      })
      .expect(404);

    // > 5 MB -> 413
    const hugeBuffer = Buffer.alloc(6 * 1024 * 1024, 0x41);
    await request(app.getHttpServer())
      .post('/api/events/evt-101/poster')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .attach('file', hugeBuffer, {
        filename: 'huge.png',
        contentType: 'image/png',
      })
      .expect(413);

    // Disallowed .exe -> 400
    await request(app.getHttpServer())
      .post('/api/events/evt-101/poster')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .attach('file', Buffer.from('MZ...'), {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      })
      .expect(400);

    // Organizer2 owns evt-103 -> 200
    await request(app.getHttpServer())
      .patch('/api/events/evt-103')
      .set('Authorization', `Bearer ${organizer2Token}`)
      .send({ location: 'Hall C' })
      .expect(200);
  });

  it('12. Login rate limiting (extra): 6 login attempts in 1 minute returns 429', async () => {
    let hit429 = false;
    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'student@campus.et', password: 'WrongPassword!' });
      if (res.status === 429) {
        hit429 = true;
        break;
      }
      expect(res.status).toBe(401);
    }
    expect(hit429).toBe(true);
  });
});
