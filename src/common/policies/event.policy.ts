import { Injectable } from '@nestjs/common';
import type { Event } from '../../events/entities/event.entity.js';
import type { AuthUser } from '../../users/users.service.js';

/**
 * Actions a caller can attempt on a Campus Fair event.
 *
 * | Action       | Who may perform it                                   |
 * |--------------|------------------------------------------------------|
 * | read         | Everyone (public) – handled at route level           |
 * | create       | admin, organizer                                     |
 * | update       | admin OR the organizer who owns the event            |
 * | delete       | admin OR the organizer who owns the event            |
 * | publish      | admin only                                           |
 */
export type EventAction = 'create' | 'read' | 'update' | 'delete' | 'publish';

@Injectable()
export class EventPolicy {
  /**
   * Returns true when `user` may perform `action` on `event`.
   * Pass `null` for `event` on collection-level checks (create).
   */
  can(user: AuthUser, action: EventAction, event: Event | null = null): boolean {
    const isAdmin = user.roles.includes('admin');
    const isOrganizer = user.roles.includes('organizer');

    switch (action) {
      case 'read':
        // Public – guard bypasses this; included for completeness
        return true;

      case 'create':
        // Admins and organizers may create events
        return isAdmin || isOrganizer;

      case 'update':
        // Admin may update any event.
        // Organizer may only update events they own.
        if (isAdmin) return true;
        if (isOrganizer && event !== null) {
          return event.organizerId === user.id;
        }
        return false;

      case 'delete':
        // Admin may delete any event.
        // Organizer may only delete events they own.
        if (isAdmin) return true;
        if (isOrganizer && event !== null) {
          return event.organizerId === user.id;
        }
        return false;

      case 'publish':
        // Only admins may publish/unpublish events
        return isAdmin;

      default: {
        const _exhaustive: never = action;
        return _exhaustive;
      }
    }
  }
}
