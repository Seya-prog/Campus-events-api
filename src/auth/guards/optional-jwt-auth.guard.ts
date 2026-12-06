import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Attempts JWT authentication if an Authorization header is present,
 * but allows unauthenticated requests to proceed with req.user undefined.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader = req?.headers?.authorization;
    if (!authHeader) {
      return true;
    }

    try {
      const result = await super.canActivate(context);
      return Boolean(result);
    } catch {
      return true;
    }
  }

  override handleRequest<TUser = unknown>(_err: unknown, user: TUser): TUser {
    return user;
  }
}
