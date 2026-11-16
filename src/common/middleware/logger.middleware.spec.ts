import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoggerMiddleware } from './logger.middleware.js';

describe('LoggerMiddleware', () => {
  let middleware: LoggerMiddleware;

  beforeEach(() => {
    middleware = new LoggerMiddleware();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  it('should call next and register finish listener on response', () => {
    const onMock = vi.fn();
    const req = {
      method: 'GET',
      originalUrl: '/api/events',
      ip: '127.0.0.1',
      headers: { 'x-request-id': 'req-test-1' },
      get: vi.fn().mockReturnValue('Vitest-Agent'),
    } as unknown as Request;
    const res = {
      statusCode: 200,
      on: onMock,
    } as unknown as Response;
    const next = vi.fn();

    middleware.use(req, res, next);

    expect(onMock).toHaveBeenCalledWith('finish', expect.any(Function));
    expect(next).toHaveBeenCalledOnce();

    // Trigger the registered finish callback to verify logging execution without errors
    const finishCallback = onMock.mock.calls[0][1];
    expect(() => finishCallback()).not.toThrow();
  });
});
