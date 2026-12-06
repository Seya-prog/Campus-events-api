import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestTimeInterceptor } from './request-time.interceptor.js';

describe('RequestTimeInterceptor', () => {
  let interceptor: RequestTimeInterceptor;

  beforeEach(() => {
    interceptor = new RequestTimeInterceptor();
  });

  const createContext = (): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          url: '/api/tasks/mine',
          requestId: 'req-abc',
          headers: {},
        }),
      }),
    }) as unknown as ExecutionContext;

  it('should pass response values through', async () => {
    const next: CallHandler = {
      handle: vi.fn().mockReturnValue(of({ ok: true })),
    };

    const result = await lastValueFrom(interceptor.intercept(createContext(), next));
    expect(result).toEqual({ ok: true });
  });

  it('should pass errors through without swallowing them', async () => {
    const err = new Error('boom');
    const next: CallHandler = {
      handle: vi.fn().mockReturnValue(throwError(() => err)),
    };

    await expect(
      lastValueFrom(interceptor.intercept(createContext(), next)),
    ).rejects.toThrow('boom');
  });
});
