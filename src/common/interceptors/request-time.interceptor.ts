import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { RequestWithId } from '../middleware/request-id.middleware.js';

@Injectable()
export class RequestTimeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestTimeInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const start = Date.now();
    const req = context.switchToHttp().getRequest<RequestWithId>();
    const method = req?.method ?? 'HTTP';
    const url = req?.originalUrl ?? req?.url ?? '';
    const headerId = req?.headers?.['x-request-id'];
    const requestId =
      req?.requestId ?? (typeof headerId === 'string' ? headerId : 'unknown');

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - start;
          this.logger.log(`[${requestId}] ${method} ${url} - ${duration}ms`);
        },
        error: () => {
          const duration = Date.now() - start;
          this.logger.warn(`[${requestId}] ${method} ${url} failed in ${duration}ms`);
        },
      }),
    );
  }
}
