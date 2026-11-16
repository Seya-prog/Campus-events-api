import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly expectedApiKey = process.env.API_KEY ?? 'campus-admin-key';

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.headers['x-api-key'];

    if (!apiKey || apiKey !== this.expectedApiKey) {
      throw new UnauthorizedException(
        "Unauthorized: Missing or invalid API key. Please provide header 'x-api-key: campus-admin-key'",
      );
    }

    return true;
  }
}
