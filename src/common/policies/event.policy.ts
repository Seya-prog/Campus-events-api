import { Injectable } from '@nestjs/common';
import type { Event } from '../../events/entities/event.entity.js';
import type { AuthUser } from '../../users/users.service.js';

export type EventAction = 'create' | 'read' | 'update' | 'delete' | 'publish';

export type PolicyUser = Pick<AuthUser, 'id'> & {
  roles?: string[];
  role?: string;
};

@Injectable()
export class EventPolicy {
  private hasRole(user: PolicyUser | undefined | null, target: string): boolean {
    if (!user) return false;
    const targetLower = target.toLowerCase();
    const roleList = Array.isArray(user.roles)
      ? user.roles
      : user.role
        ? [user.role]
        : [];
    return roleList.some((r) => r.toLowerCase() === targetLower);
  }

  /**
   * True when the caller is an ADMIN or the ORGANIZER who owns the event.
   * Reused by events, sessions, and poster uploads.
   */
  canManage(user: PolicyUser | undefined | null, event: Event): boolean {
    if (!user) return false;
    if (this.hasRole(user, 'admin')) return true;
    if (this.hasRole(user, 'organizer')) {
      return event.organizerId !== undefined && event.organizerId === user.id;
    }
    return false;
  }

  /**
   * Published events are visible to everyone; unpublished events only to ADMIN or the owner.
   */
  canView(user: PolicyUser | undefined | null, event: Event): boolean {
    if (event.isPublished) return true;
    return this.canManage(user, event);
  }

  /**
   * Returns true when `user` may perform `action` on `event`.
   * Pass `null` for `event` on collection-level checks (create).
   */
  can(user: PolicyUser, action: EventAction, event: Event | null = null): boolean {
    const isAdmin = this.hasRole(user, 'admin');
    const isOrganizer = this.hasRole(user, 'organizer');

    switch (action) {
      case 'read':
        return event === null ? true : this.canView(user, event);

      case 'create':
        return isAdmin || isOrganizer;

      case 'update':
      case 'delete':
        if (event === null) return isAdmin;
        return this.canManage(user, event);

      case 'publish':
        return isAdmin;

      default: {
        const _exhaustive: never = action;
        return _exhaustive;
      }
    }
  }
}
