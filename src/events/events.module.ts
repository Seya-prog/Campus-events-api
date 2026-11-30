import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { EventOwnershipGuard } from '../common/guards/event-ownership.guard.js';
import { EventsAuditMiddleware } from '../common/middleware/events-audit.middleware.js';
import { EventPolicy } from '../common/policies/event.policy.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  controllers: [EventsController],
  providers: [EventsService, EventPolicy, EventOwnershipGuard],
  exports: [EventsService],
})
export class EventsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply feature-scoped middleware specifically to EventsController
    consumer.apply(EventsAuditMiddleware).forRoutes(EventsController);
  }
}
