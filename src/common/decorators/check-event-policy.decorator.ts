import { SetMetadata } from '@nestjs/common';
import type { EventAction } from '../policies/event.policy.js';

export const EVENT_ACTION_KEY = 'event_action';

/**
 * Marks a route handler with the EventAction the caller is attempting.
 * EventOwnershipGuard reads this key to know which policy rule to apply.
 *
 * @example
 * @CheckEventPolicy('update')
 * @UseGuards(EventOwnershipGuard)
 * @Patch(':id')
 * update(...) {}
 */
export const CheckEventPolicy = (action: EventAction) =>
  SetMetadata(EVENT_ACTION_KEY, action);
