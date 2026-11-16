import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestIdMiddleware } from './request-id.middleware.js';

describe('RequestIdMiddleware', () => {
  let middleware: RequestIdMiddleware;

  beforeEach(() => {
    middleware = new RequestIdMiddleware();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  it('should generate a new X-Request-Id if none is present in request', () => {
    const req = { headers: {} } as Request;
    const setHeaderMock = vi.fn();
    const res = { setHeader: setHeaderMock } as unknown as Response;
    const next = vi.fn();

    middleware.use(req, res, next);

    expect(req.headers['x-request-id']).toBeDefined();
    expect(typeof req.headers['x-request-id']).toBe('string');
    expect(setHeaderMock).toHaveBeenCalledWith(
      'X-Request-Id',
      req.headers['x-request-id'],
    );
    expect(next).toHaveBeenCalledOnce();
  });

  it('should preserve existing X-Request-Id from request headers', () => {
    const existingId = 'custom-request-id-12345';
    const req = { headers: { 'x-request-id': existingId } } as unknown as Request;
    const setHeaderMock = vi.fn();
    const res = { setHeader: setHeaderMock } as unknown as Response;
    const next = vi.fn();

    middleware.use(req, res, next);

    expect(req.headers['x-request-id']).toBe(existingId);
    expect(setHeaderMock).toHaveBeenCalledWith('X-Request-Id', existingId);
    expect(next).toHaveBeenCalledOnce();
  });
});
