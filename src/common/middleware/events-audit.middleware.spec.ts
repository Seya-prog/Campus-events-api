import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsAuditMiddleware } from './events-audit.middleware.js';

describe('EventsAuditMiddleware', () => {
  let middleware: EventsAuditMiddleware;

  beforeEach(() => {
    middleware = new EventsAuditMiddleware();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  it('should set X-Feature-Module header and call next', () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/events',
    } as Request;
    const setHeaderMock = vi.fn();
    const res = {
      setHeader: setHeaderMock,
    } as unknown as Response;
    const next = vi.fn();

    middleware.use(req, res, next);

    expect(setHeaderMock).toHaveBeenCalledWith('X-Feature-Module', 'CampusEvents');
    expect(next).toHaveBeenCalledOnce();
  });
});
