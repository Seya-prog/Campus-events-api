import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );
    if (!required?.length) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    const userRoles: string[] = Array.isArray(user?.roles)
      ? user.roles
      : req.headers?.['x-user-role']
        ? [String(req.headers['x-user-role']).toLowerCase()]
        : [];

    const allowed = required.some((role) =>
      userRoles.map((r) => r.toLowerCase()).includes(role.toLowerCase()),
    );

    if (!allowed) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
