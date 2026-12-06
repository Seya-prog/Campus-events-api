import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { EventOwnershipGuard } from '../common/guards/event-ownership.guard.js';
import { EventsAuditMiddleware } from '../common/middleware/events-audit.middleware.js';
import { EventPolicy } from '../common/policies/event.policy.js';
import { MailModule } from '../mail/mail.module.js';
import { UsersModule } from '../users/users.module.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  imports: [UsersModule, MailModule],
  controllers: [EventsController],
  providers: [
    EventsService,
    EventPolicy,
    EventOwnershipGuard,
    OptionalJwtAuthGuard,
  ],
  exports: [EventsService],
})
export class EventsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply feature-scoped middleware specifically to EventsController
    consumer.apply(EventsAuditMiddleware).forRoutes(EventsController);
  }
}
