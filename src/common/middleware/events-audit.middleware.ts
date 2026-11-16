import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class EventsAuditMiddleware implements NestMiddleware {
  private readonly logger = new Logger('EventsAudit');

  use(req: Request, res: Response, next: NextFunction): void {
    res.setHeader('X-Feature-Module', 'CampusEvents');
    this.logger.debug?.(`Events route accessed: ${req.method} ${req.originalUrl}`);
    next();
  }
}
