import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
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
 * 1. Reads the required EventAction from @CheckEventPolicy() metadata.
 * 2. Loads the event from EventsService → 404 if not found.
 * 3. Runs EventPolicy.can() → 403 if denied.
 * 4. Attaches the loaded event to req.event for the controller to use.
 *
 * Privacy rule: We return 404 (not 403) only when the event genuinely
 * does not exist.  For authorization failures we return 403 so the
 * caller knows they are authenticated but not permitted.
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

    // No policy metadata → guard is not applicable on this route
    if (!action) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user as AuthUser;
    const id: string = req.params?.id;

    // Load event — throws NotFoundException (→ 404) if missing
    const event = this.eventsService.findOne(id);

    // Cache on request so controller can reuse without a second lookup
    req.event = event;

    // Apply policy
    const allowed = this.eventPolicy.can(user, action, event);
    if (!allowed) {
      throw new ForbiddenException(
        `You do not have permission to ${action} this event`,
      );
    }

    return true;
  }
}
