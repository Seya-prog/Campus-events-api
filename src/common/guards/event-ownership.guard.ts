import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EventsService } from '../../events/events.service.js';
import type { AuthUser } from '../../users/users.service.js';
import { EVENT_ACTION_KEY } from '../decorators/check-event-policy.decorator.js';
import type { EventAction } from '../policies/event.policy.js';
import { EventPolicy } from '../policies/event.policy.js';

/**
 * Guards routes that target a specific event (:id param).
 *
 * Privacy rule: When an event does not exist OR the caller does not own it,
 * throw NotFoundException (404) with the identical message so non-owners
 * cannot probe whether an event ID exists.
 */
@Injectable()
export class EventOwnershipGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly eventsService: EventsService,
    private readonly eventPolicy: EventPolicy,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const action = this.reflector.getAllAndOverride<EventAction>(
      EVENT_ACTION_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    if (!action) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user as AuthUser;
    const id: string = req.params?.id;

    // Load event — throws NotFoundException (404) if missing
    const event = this.eventsService.findOne(id);

    // Apply policy — throw identical 404 when caller lacks ownership/management rights
    const allowed = this.eventPolicy.can(user, action, event);
    if (!allowed) {
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }

    req.event = event;
    return true;
  }
}
