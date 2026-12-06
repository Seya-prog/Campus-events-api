import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import helmet from 'helmet';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { RequestTimeInterceptor } from '../src/common/interceptors/request-time.interceptor.js';

describe('Task Manager API (e2e)', () => {
  let app: INestApplication<App>;
  const uploadedFiles: string[] = [];

  beforeAll(async () => {
    process.env.JWT_SECRET ??= 'e2e-test-jwt-secret-must-be-long-enough';
    process.env.JWT_ACCESS_SECRET ??= 'e2e-test-jwt-access-secret-must-be-long';
    process.env.JWT_REFRESH_SECRET ??= 'e2e-test-jwt-refresh-secret-must-be-long';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(helmet());
    app.enableCors({ origin: ['http://localhost:3001'], credentials: true });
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
  });

  afterAll(async () => {
    for (const filename of uploadedFiles) {
      const target = join(process.cwd(), 'uploads', filename);
      if (existsSync(target)) {
        rmSync(target, { force: true });
      }
    }
    await app.close();
  });

  it('registers users, blocks duplicate emails, and authenticates users and staff', async () => {
    const regRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Task User One',
        email: 'TaskUser1@Example.com',
        password: 'Password123!',
      })
      .expect(201);

    expect(regRes.headers['x-request-id']).toBeDefined();
    expect(regRes.body).toEqual({
      id: expect.any(Number),
      name: 'Task User One',
      email: 'taskuser1@example.com',
      roles: ['customer'],
    });
    expect(regRes.body.passwordHash).toBeUndefined();

    // Duplicate email (case-insensitive) -> 409 shaped by AllExceptionsFilter
    const dupRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Duplicate',
        email: 'taskuser1@example.com',
        password: 'Password123!',
      })
      .expect(409);

    expect(dupRes.body).toEqual(
      expect.objectContaining({
        statusCode: 409,
        requestId: expect.any(String),
        timestamp: expect.any(String),
      }),
    );

    // Non-whitelisted field -> 400
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'badextra@example.com',
        password: 'Password123!',
        role: 'staff',
      })
      .expect(400);

    // Second user
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Task User Two',
        email: 'taskuser2@example.com',
        password: 'Password123!',
      })
      .expect(201);
  });

  it('enforces task CRUD, ownership (404 for strangers), and staff-only /tasks/all (403 for non-staff)', async () => {
    const loginUser1 = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'taskuser1@example.com', password: 'Password123!' })
      .expect(200);
    const token1 = loginUser1.body.accessToken as string;

    const loginUser2 = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'taskuser2@example.com', password: 'Password123!' })
      .expect(200);
    const token2 = loginUser2.body.accessToken as string;

    const loginStaff = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'staff@example.et', password: 'Password123!' })
      .expect(200);
    const staffToken = loginStaff.body.accessToken as string;

    // Unauthenticated -> 401
    await request(app.getHttpServer()).get('/api/tasks/mine').expect(401);

    // Create task as user1
    const created = await request(app.getHttpServer())
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({ title: 'User 1 Private Task', description: 'Secret notes' })
      .expect(201);

    const taskId = created.body.id as string;
    expect(taskId).toBeDefined();
    expect(created.body.title).toBe('User 1 Private Task');

    // Reject unknown field (e.g. ownerId) via forbidNonWhitelisted
    await request(app.getHttpServer())
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({ title: 'Sneaky Task', ownerId: 999 })
      .expect(400);

    // GET /tasks/mine for user1 vs user2
    const mine1 = await request(app.getHttpServer())
      .get('/api/tasks/mine')
      .set('Authorization', `Bearer ${token1}`)
      .expect(200);
    expect(mine1.body).toHaveLength(1);

    const mine2 = await request(app.getHttpServer())
      .get('/api/tasks/mine')
      .set('Authorization', `Bearer ${token2}`)
      .expect(200);
    expect(mine2.body).toHaveLength(0);

    // Ownership privacy: user2 gets 404 (never 403) on GET/PATCH/DELETE
    await request(app.getHttpServer())
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token2}`)
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ title: 'Hijacked' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token2}`)
      .expect(404);

    // Non-staff gets 403 on GET /tasks/all
    await request(app.getHttpServer())
      .get('/api/tasks/all')
      .set('Authorization', `Bearer ${token1}`)
      .expect(403);

    // Staff gets 200 on GET /tasks/all
    const allRes = await request(app.getHttpServer())
      .get('/api/tasks/all')
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(200);
    expect(allRes.body.some((t: { id: string }) => t.id === taskId)).toBe(true);

    // Owner updates and deletes their task
    const updated = await request(app.getHttpServer())
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ title: 'User 1 Updated Task' })
      .expect(200);
    expect(updated.body.title).toBe('User 1 Updated Task');

    await request(app.getHttpServer())
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token1}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token1}`)
      .expect(404);
  });

  it('handles file uploads with auth, type, missing file, and size checks', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'taskuser1@example.com', password: 'Password123!' })
      .expect(200);
    const token = loginRes.body.accessToken as string;

    // 401 without token
    await request(app.getHttpServer()).post('/api/uploads').expect(401);

    // 400 when file is missing
    await request(app.getHttpServer())
      .post('/api/uploads')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);

    // 400 on disallowed mime type
    await request(app.getHttpServer())
      .post('/api/uploads')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    // 413 when > 5 MB
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 10, 0x41);
    await request(app.getHttpServer())
      .post('/api/uploads')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', oversized, {
        filename: 'large.png',
        contentType: 'image/png',
      })
      .expect(413);

    // 201 on valid PNG with server-generated filename
    const uploadRes = await request(app.getHttpServer())
      .post('/api/uploads')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('fake-png-bytes'), {
        filename: '../../evil-path.PNG',
        contentType: 'image/png',
      })
      .expect(201);

    expect(uploadRes.body).toEqual({
      filename: expect.stringMatching(/^\d+-\d+\.png$/),
      size: 14,
      mimetype: 'image/png',
    });
    uploadedFiles.push(uploadRes.body.filename);
  });

  it('enforces stricter rate limiting on POST /api/auth/login (429)', async () => {
    // Wait/check: previous tests already called /api/auth/login 4 times on this AppModule instance;
    // keep sending bad credentials until 429 is returned (limit is 5 per 60s).
    let hit429 = false;
    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'unknown@example.com', password: 'WrongPassword123!' });
      if (res.status === 429) {
        hit429 = true;
        break;
      }
      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid credentials');
    }
    expect(hit429).toBe(true);
  });
});
