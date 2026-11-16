import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { EventsAuditMiddleware } from '../common/middleware/events-audit.middleware.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply feature-scoped middleware specifically to EventsController
    consumer.apply(EventsAuditMiddleware).forRoutes(EventsController);
  }
}
