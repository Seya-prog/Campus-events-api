import { describe, expect, it } from 'vitest';
import type { Event } from '../../events/entities/event.entity.js';
import type { AuthUser } from '../../users/users.service.js';
import { EventPolicy } from './event.policy.js';

const policy = new EventPolicy();

const admin: AuthUser = { id: 9, email: 'admin@campus.et', roles: ['admin'] };
const organizer1: AuthUser = { id: 6, email: 'organizer1@campus.et', roles: ['organizer'] };
const organizer2: AuthUser = { id: 7, email: 'organizer2@campus.et', roles: ['organizer'] };
const student: AuthUser = { id: 8, email: 'student@campus.et', roles: ['student'] };

const ownedEvent: Event = {
  id: 'evt-101',
  title: 'Test Event',
  description: 'Desc',
  location: 'Hall A',
  eventDate: '2026-12-04T09:00:00.000Z',
  category: 'technology',
  isPublished: true,
  organizerId: 6,
};

const unownedEvent: Event = { ...ownedEvent, id: 'evt-104', organizerId: undefined };

describe('EventPolicy', () => {
  describe('create', () => {
    it('admin may create', () => expect(policy.can(admin, 'create')).toBe(true));
    it('organizer may create', () => expect(policy.can(organizer1, 'create')).toBe(true));
    it('student may NOT create', () => expect(policy.can(student, 'create')).toBe(false));
  });

  describe('read', () => {
    it('anyone may read', () => {
      expect(policy.can(student, 'read', ownedEvent)).toBe(true);
      expect(policy.can(admin, 'read', ownedEvent)).toBe(true);
    });
  });

  describe('update', () => {
    it('admin may update any event', () => {
      expect(policy.can(admin, 'update', ownedEvent)).toBe(true);
      expect(policy.can(admin, 'update', unownedEvent)).toBe(true);
    });

    it('organizer may update their own event', () =>
      expect(policy.can(organizer1, 'update', ownedEvent)).toBe(true));

    it('organizer may NOT update another organizer\'s event', () =>
      expect(policy.can(organizer2, 'update', ownedEvent)).toBe(false));

    it('organizer may NOT update admin-created event (no organizerId)', () =>
      expect(policy.can(organizer1, 'update', unownedEvent)).toBe(false));

    it('student may NOT update', () =>
      expect(policy.can(student, 'update', ownedEvent)).toBe(false));
  });

  describe('delete', () => {
    it('admin may delete any event', () => {
      expect(policy.can(admin, 'delete', ownedEvent)).toBe(true);
      expect(policy.can(admin, 'delete', unownedEvent)).toBe(true);
    });

    it('organizer may delete their own event', () =>
      expect(policy.can(organizer1, 'delete', ownedEvent)).toBe(true));

    it('organizer may NOT delete another organizer\'s event', () =>
      expect(policy.can(organizer2, 'delete', ownedEvent)).toBe(false));

    it('student may NOT delete', () =>
      expect(policy.can(student, 'delete', ownedEvent)).toBe(false));
  });

  describe('publish', () => {
    it('admin may publish', () => expect(policy.can(admin, 'publish', ownedEvent)).toBe(true));
    it('organizer may NOT publish', () =>
      expect(policy.can(organizer1, 'publish', ownedEvent)).toBe(false));
    it('student may NOT publish', () =>
      expect(policy.can(student, 'publish', ownedEvent)).toBe(false));
  });

  describe('canManage', () => {
    it('allows ADMIN and owning ORGANIZER regardless of role casing', () => {
      expect(policy.canManage({ id: 99, role: 'ADMIN' }, ownedEvent)).toBe(true);
      expect(policy.canManage({ id: 6, role: 'ORGANIZER' }, ownedEvent)).toBe(true);
    });

    it('denies non-owner ORGANIZER and STUDENT', () => {
      expect(policy.canManage({ id: 7, role: 'ORGANIZER' }, ownedEvent)).toBe(false);
      expect(policy.canManage({ id: 8, role: 'STUDENT' }, ownedEvent)).toBe(false);
    });
  });

  describe('canView', () => {
    const unpublishedOwned: Event = { ...ownedEvent, id: 'evt-unpub', isPublished: false };

    it('allows everyone to view published events', () => {
      expect(policy.canView(null, ownedEvent)).toBe(true);
      expect(policy.canView(student, ownedEvent)).toBe(true);
      expect(policy.canView(organizer2, ownedEvent)).toBe(true);
    });

    it('allows only ADMIN and owner ORGANIZER to view unpublished events', () => {
      expect(policy.canView(admin, unpublishedOwned)).toBe(true);
      expect(policy.canView(organizer1, unpublishedOwned)).toBe(true);
      expect(policy.canView(organizer2, unpublishedOwned)).toBe(false);
      expect(policy.canView(student, unpublishedOwned)).toBe(false);
      expect(policy.canView(null, unpublishedOwned)).toBe(false);
    });
  });
});
