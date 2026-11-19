import { ExecutionContext, CallHandler } from '@nestjs/common';
import type { Request } from 'express';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TimingInterceptor } from './timing.interceptor.js';

describe('TimingInterceptor', () => {
  let interceptor: TimingInterceptor;

  beforeEach(() => {
    interceptor = new TimingInterceptor();
  });

  const createMockContext = (method = 'GET', url = '/api/events'): ExecutionContext => {
    const req = { method, url } as unknown as Request;
    return {
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;
  };

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('should call next.handle() and return an observable', async () => {
    const context = createMockContext('GET', '/api/events');
    const next: CallHandler = {
      handle: vi.fn().mockReturnValue(of({ data: 'test' })),
    };

    const observable = interceptor.intercept(context, next);
    expect(next.handle).toHaveBeenCalled();

    let result: any;
    observable.subscribe((val) => {
      result = val;
    });

    expect(result).toEqual({ data: 'test' });
  });
});
