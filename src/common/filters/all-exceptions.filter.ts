import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { RequestWithId } from '../middleware/request-id.middleware.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId & Request>();

    const rawHeaderId = request?.headers?.['x-request-id'];
    const requestId =
      request?.requestId ??
      (typeof rawHeaderId === 'string' ? rawHeaderId : undefined) ??
      'unknown';

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
      ) {
        const resMsg = (exceptionResponse as { message: unknown }).message;
        if (typeof resMsg === 'string' || Array.isArray(resMsg)) {
          message = resMsg as string | string[];
        }
      } else {
        message = exception.message;
      }
    } else {
      const errorDetail =
        exception instanceof Error ? exception.stack ?? exception.message : String(exception);
      this.logger.error(`[${requestId}] Unhandled exception: ${errorDetail}`);
    }

    response.status(statusCode).json({
      statusCode,
      message,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }
}
