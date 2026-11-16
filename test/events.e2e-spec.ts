import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('Campus Events API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  // Test 1: Get all events
  it('1. GET /api/events - should return paginated list of events with consistent format and X-Total-Count header', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events')
      .expect(200);

    expect(res.headers['x-total-count']).toBeDefined();
    expect(res.body).toHaveProperty('items');
    expect(res.body).toHaveProperty('total');
    expect(res.body).toHaveProperty('page', 1);
    expect(res.body).toHaveProperty('limit', 5);
    expect(res.body).toHaveProperty('totalPages');
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeLessThanOrEqual(5);
  });

  // Test 2: Filter by category
  it('2. GET /api/events?category=technology - should filter events by category', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events?category=technology')
      .expect(200);

    expect(res.body.items.length).toBeGreaterThan(0);
    res.body.items.forEach((item: any) => {
      expect(item.category.toLowerCase()).toBe('technology');
    });
  });

  // Test 3: Filter by publication status
  it('3. GET /api/events?isPublished=true - should filter events by publication status', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events?isPublished=true')
      .expect(200);

    expect(res.body.items.length).toBeGreaterThan(0);
    res.body.items.forEach((item: any) => {
      expect(item.isPublished).toBe(true);
    });
  });

  // Test 4: Sort and paginate
  it('4. GET /api/events?sortBy=eventDate&order=asc&page=2&limit=2 - should sort and paginate correctly', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events?sortBy=eventDate&order=asc&page=2&limit=2')
      .expect(200);

    expect(res.body.page).toBe(2);
    expect(res.body.limit).toBe(2);
    expect(res.body.items.length).toBe(2);
    expect(res.body.totalPages).toBeGreaterThanOrEqual(2);
  });

  // Test 5: Get upcoming events
  it('5. GET /api/events/upcoming - should return events today or later without matching :id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events/upcoming')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    res.body.forEach((event: any) => {
      expect(new Date(event.eventDate).getTime()).toBeGreaterThanOrEqual(
        today.getTime(),
      );
    });
  });

  // Test 6: Get an existing event
  it('6. GET /api/events/evt-101 - should return single event by id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events/evt-101')
      .expect(200);

    expect(res.body.id).toBe('evt-101');
    expect(res.body.title).toBe('Intro to Cloud Computing');
    expect(res.body.category).toBe('technology');
  });

  // Test 7: Request a missing event
  it('7. GET /api/events/not-real - should return 404 Not Found for missing event', async () => {
    await request(app.getHttpServer()).get('/api/events/not-real').expect(404);
  });

  // Test 8: Get sessions for an event
  it('8. GET /api/events/evt-101/sessions - should return all sessions for an event', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events/evt-101/sessions')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
    res.body.forEach((session: any) => {
      expect(session.eventId).toBe('evt-101');
    });
  });

  // Test 9: Get a session under its event
  it('9. GET /api/events/evt-101/sessions/ses-201 - should return specific session for an event', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events/evt-101/sessions/ses-201')
      .expect(200);

    expect(res.body.id).toBe('ses-201');
    expect(res.body.eventId).toBe('evt-101');
    expect(res.body.title).toBe('Keynote: What is Cloud Native?');
  });

  // Cross-check: Session belonging to another event returns 404
  it('should return 404 if session ID exists but belongs to a different event', async () => {
    // ses-203 belongs to evt-102, so requesting it under evt-101 must return 404
    await request(app.getHttpServer())
      .get('/api/events/evt-101/sessions/ses-203')
      .expect(404);
  });

  // Guard verification: Unauthorized without API key
  it('Guard: POST /api/events - should reject request with 401 Unauthorized when x-api-key is missing', async () => {
    const newEvent = {
      title: 'Protected Event',
      description: 'A test event without API key',
      location: 'Room 101',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
    };

    await request(app.getHttpServer())
      .post('/api/events')
      .send(newEvent)
      .expect(401);
  });

  // Guard verification: Unauthorized with wrong API key
  it('Guard: POST /api/events - should reject request with 401 Unauthorized when x-api-key is invalid', async () => {
    const newEvent = {
      title: 'Protected Event',
      description: 'A test event with wrong API key',
      location: 'Room 101',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
    };

    await request(app.getHttpServer())
      .post('/api/events')
      .set('x-api-key', 'wrong-key')
      .send(newEvent)
      .expect(401);
  });

  // RolesGuard verification: Forbidden when role is missing
  it('RolesGuard: POST /api/events - should reject request with 403 Forbidden when x-user-role is missing', async () => {
    const newEvent = {
      title: 'Role Protected Event',
      description: 'Missing role',
      location: 'Room 101',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
    };

    await request(app.getHttpServer())
      .post('/api/events')
      .set('x-api-key', 'campus-admin-key')
      .send(newEvent)
      .expect(403);
  });

  // RolesGuard verification: Forbidden when role is insufficient
  it('RolesGuard: POST /api/events - should reject request with 403 Forbidden when x-user-role is student', async () => {
    const newEvent = {
      title: 'Role Protected Event',
      description: 'Student role',
      location: 'Room 101',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
    };

    await request(app.getHttpServer())
      .post('/api/events')
      .set('x-api-key', 'campus-admin-key')
      .set('x-user-role', 'student')
      .send(newEvent)
      .expect(403);
  });

  // Test 10: Create a valid event (with valid API key and admin role)
  it('10. POST /api/events - should create event and return 201 Created when valid x-api-key and x-user-role are provided', async () => {
    const newEvent = {
      title: 'Intro to Cloud Computing Advanced',
      description: 'A deeper dive into Kubernetes, Terraform, and AWS.',
      location: 'Engineering Block, Room 2',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
    };

    const res = await request(app.getHttpServer())
      .post('/api/events')
      .set('x-api-key', 'campus-admin-key')
      .set('x-user-role', 'admin')
      .send(newEvent)
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.title).toBe(newEvent.title);
    expect(res.body.category).toBe(newEvent.category);

    // Verify it can be retrieved
    await request(app.getHttpServer())
      .get(`/api/events/${res.body.id}`)
      .expect(200);
  });

  // Test 11: Create an event with missing title (with valid API key and admin role)
  it('11. POST /api/events - should return 400 Bad Request when title is missing even with valid API key and role', async () => {
    const invalidEvent = {
      description: 'Missing title event',
      location: 'Engineering Block, Room 2',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
    };

    await request(app.getHttpServer())
      .post('/api/events')
      .set('x-api-key', 'campus-admin-key')
      .set('x-user-role', 'admin')
      .send(invalidEvent)
      .expect(400);
  });

  // RolesGuard: Delete event requires admin role
  it('RolesGuard: DELETE /api/events/:id - should return 403 Forbidden without admin role', async () => {
    await request(app.getHttpServer())
      .delete('/api/events/evt-106')
      .expect(403);
  });

  it('RolesGuard: DELETE /api/events/:id - should delete event with 204 No Content when x-user-role is admin', async () => {
    await request(app.getHttpServer())
      .delete('/api/events/evt-106')
      .set('x-user-role', 'admin')
      .expect(204);

    // Verify event is deleted
    await request(app.getHttpServer())
      .get('/api/events/evt-106')
      .expect(404);
  });

  // Stretch Challenge 1: Title search
  it('should filter events by keyword search in title', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events?search=career')
      .expect(200);

    expect(res.body.items.length).toBe(1);
    expect(res.body.items[0].title).toBe('Campus Career Fair 2026');
  });

  // Stretch Challenge 2: Reject unsupported sortBy field
  it('should return 400 Bad Request for unsupported sortBy query', async () => {
    await request(app.getHttpServer())
      .get('/api/events?sortBy=unsupportedField')
      .expect(400);
  });

  // Stretch Challenge 3: Published events endpoint
  it('GET /api/events/published - should return only published events', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events/published')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    res.body.forEach((event: any) => {
      expect(event.isPublished).toBe(true);
    });
  });

  // Middleware verification tests
  it('Middleware: should auto-generate X-Request-Id and apply X-Feature-Module headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/events')
      .expect(200);

    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-feature-module']).toBe('CampusEvents');
  });

  it('Middleware: should preserve client-supplied X-Request-Id', async () => {
    const customTraceId = 'client-trace-id-999';
    const res = await request(app.getHttpServer())
      .get('/api/events')
      .set('X-Request-Id', customTraceId)
      .expect(200);

    expect(res.headers['x-request-id']).toBe(customTraceId);
    expect(res.headers['x-feature-module']).toBe('CampusEvents');
  });
});
