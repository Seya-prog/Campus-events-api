import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  const createMockContext = (
    headers: Record<string, string> = {},
    user?: { roles: string[] },
  ): ExecutionContext => {
    const req = { headers, user } as unknown as Request;
    return {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;
  };

  it('should allow access when no roles are required on handler/class', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const context = createMockContext();
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow access when authenticated user has the required role on req.user.roles', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['staff']);
    const context = createMockContext({}, { roles: ['staff'] });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow access when either role in @Roles matches (e.g. courier or staff)', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['courier', 'staff']);
    const context = createMockContext({}, { roles: ['courier'] });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should throw ForbiddenException ("Insufficient role") when authenticated user lacks the required role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['staff']);
    const context = createMockContext({}, { roles: ['customer'] });
    expect(() => guard.canActivate(context)).toThrow(new ForbiddenException('Insufficient role'));
  });

  it('should allow access when user possesses role via legacy x-user-role header', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    const context = createMockContext({ 'x-user-role': 'admin' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should throw ForbiddenException when user lacks role and has neither token roles nor header', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    const context = createMockContext({});
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
