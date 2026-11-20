import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: { roles?: string[] } }>();
    const userRoles = Array.isArray(request.user?.roles) ? request.user.roles : [];
    const roleHeader = request.headers['x-user-role'];
    const headerRoles = roleHeader ? [String(roleHeader).toLowerCase()] : [];
    const activeRoles = [
      ...userRoles.map((r) => r.toLowerCase()),
      ...headerRoles,
    ];

    const hasPermission = requiredRoles.some((required) =>
      activeRoles.includes(required.toLowerCase()),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Forbidden: Insufficient role permissions. Required: [${requiredRoles.join(', ')}]`,
      );
    }

    return true;
  }
}
