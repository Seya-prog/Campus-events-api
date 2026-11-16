import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || 'Unknown-Agent';
    const rawRequestId = req.headers['x-request-id'];
    const requestId = Array.isArray(rawRequestId)
      ? rawRequestId.join(',')
      : (rawRequestId ?? 'no-id');
    const startTime = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - startTime;
      const message = `[ReqID: ${requestId}] ${method} ${originalUrl} ${statusCode} - ${duration}ms [${userAgent}] - ${ip}`;

      if (statusCode >= 500) {
        this.logger.error(message);
      } else if (statusCode >= 400) {
        this.logger.warn(message);
      } else {
        this.logger.log(message);
      }
    });

    next();
  }
}
