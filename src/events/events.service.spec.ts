import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventPolicy } from '../common/policies/event.policy.js';
import type { MailService } from '../mail/mail.service.js';
import type { UsersService } from '../users/users.service.js';
import { EventsService } from './events.service.js';

describe('EventsService', () => {
  let service: EventsService;

  beforeEach(() => {
    service = new EventsService();
  });

  describe('findAll', () => {
    it('should return paginated events with default pagination (limit=5, page=1)', () => {
      const result = service.findAll();
      expect(result.items.length).toBe(5);
      expect(result.total).toBe(6);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(5);
      expect(result.totalPages).toBe(2);
    });

    it('should filter events by category', () => {
      const result = service.findAll({ category: 'technology' });
      expect(result.items.length).toBe(3);
      expect(result.total).toBe(3);
      result.items.forEach((event) => {
        expect(event.category.toLowerCase()).toBe('technology');
      });
    });

    it('should filter events by location with case-insensitive substring match', () => {
      const result = service.findAll({ location: 'main' });
      expect(result.items.length).toBe(1);
      expect(result.items[0].location).toBe('Main Hall');
    });

    it('should filter events by publication status (isPublished = true)', () => {
      const result = service.findAll({ isPublished: true, limit: 10 });
      expect(result.total).toBe(5);
      result.items.forEach((event) => {
        expect(event.isPublished).toBe(true);
      });
    });

    it('should filter events by publication status (isPublished = false)', () => {
      const result = service.findAll({ isPublished: false });
      expect(result.total).toBe(1);
      expect(result.items[0].id).toBe('evt-105');
      expect(result.items[0].isPublished).toBe(false);
    });

    it('should filter by title search keyword', () => {
      const result = service.findAll({ search: 'cloud' });
      expect(result.items.length).toBe(1);
      expect(result.items[0].title).toBe('Intro to Cloud Computing');
    });

    it('should filter by dateFrom and dateTo', () => {
      const result = service.findAll({
        dateFrom: '2026-11-01T00:00:00.000Z',
        dateTo: '2026-11-30T23:59:59.999Z',
      });
      expect(result.total).toBe(2);
      expect(result.items.map((e) => e.id)).toEqual(
        expect.arrayContaining(['evt-102', 'evt-106']),
      );
    });

    it('should sort by eventDate ascending and paginate', () => {
      const result = service.findAll({
        sortBy: 'eventDate',
        order: 'asc',
        page: 2,
        limit: 2,
      });

      expect(result.page).toBe(2);
      expect(result.limit).toBe(2);
      expect(result.total).toBe(6);
      expect(result.totalPages).toBe(3);
      expect(result.items.length).toBe(2);

      // Verify page 2 items are chronologically after page 1
      const page1 = service.findAll({
        sortBy: 'eventDate',
        order: 'asc',
        page: 1,
        limit: 2,
      });
      const lastPage1Date = new Date(page1.items[1].eventDate).getTime();
      const firstPage2Date = new Date(result.items[0].eventDate).getTime();
      expect(firstPage2Date).toBeGreaterThanOrEqual(lastPage1Date);
    });

    it('should sort a copy without mutating the original seed data', () => {
      const initialFirstEvent = service.findAll({ limit: 1 }).items[0].id;
      // Sort in descending order
      service.findAll({ sortBy: 'title', order: 'desc', limit: 10 });
      // Subsequent query without sort should maintain original order
      const subsequentFirstEvent = service.findAll({ limit: 1 }).items[0].id;
      expect(initialFirstEvent).toBe(subsequentFirstEvent);
    });

    it('should throw BadRequestException for unsupported sortBy field', () => {
      expect(() =>
        service.findAll({ sortBy: 'invalidField' as any }),
      ).toThrow(BadRequestException);
    });

    it('should throw BadRequestException for unsupported order', () => {
      expect(() =>
        service.findAll({ sortBy: 'eventDate', order: 'invalidOrder' as any }),
      ).toThrow(BadRequestException);
    });
  });

  describe('findUpcoming', () => {
    it('should return events today or later', () => {
      const upcoming = service.findUpcoming();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      upcoming.forEach((event) => {
        expect(new Date(event.eventDate).getTime()).toBeGreaterThanOrEqual(
          today.getTime(),
        );
      });
      // Past event evt-104 (2026-10-10) should not be included
      expect(upcoming.some((e) => e.id === 'evt-104')).toBe(false);
    });
  });

  describe('findPublished', () => {
    it('should return only published events', () => {
      const published = service.findPublished();
      expect(published.length).toBe(5);
      published.forEach((event) => {
        expect(event.isPublished).toBe(true);
      });
    });
  });

  describe('findOne', () => {
    it('should return an event by id', () => {
      const event = service.findOne('evt-101');
      expect(event).toBeDefined();
      expect(event.id).toBe('evt-101');
      expect(event.title).toBe('Intro to Cloud Computing');
    });

    it('should throw NotFoundException for non-existent id', () => {
      expect(() => service.findOne('not-real')).toThrow(NotFoundException);
    });
  });

  describe('findSessionsByEventId', () => {
    it('should return sessions for an existing event', () => {
      const sessions = service.findSessionsByEventId('evt-101');
      expect(sessions.length).toBe(2);
      expect(sessions[0].id).toBe('ses-201');
      expect(sessions[1].id).toBe('ses-202');
    });

    it('should throw NotFoundException if event does not exist', () => {
      expect(() => service.findSessionsByEventId('non-existent')).toThrow(
        NotFoundException,
      );
    });
  });

  describe('findSession', () => {
    it('should return a session when it belongs to the event', () => {
      const session = service.findSession('evt-101', 'ses-201');
      expect(session).toBeDefined();
      expect(session.id).toBe('ses-201');
      expect(session.eventId).toBe('evt-101');
    });

    it('should throw NotFoundException if session does not belong to event', () => {
      // ses-203 belongs to evt-102, not evt-101
      expect(() => service.findSession('evt-101', 'ses-203')).toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if event does not exist', () => {
      expect(() => service.findSession('evt-999', 'ses-201')).toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if session id does not exist', () => {
      expect(() => service.findSession('evt-101', 'ses-999')).toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create an event with valid data', () => {
      const newEventData = {
        title: 'Quantum Computing Intro',
        description: 'Exploring quantum bits and algorithms.',
        location: 'Physics Lab 1',
        eventDate: '2026-12-20T10:00:00.000Z',
        category: 'technology',
        isPublished: true,
      };

      const created = service.create(newEventData);
      expect(created.id).toBeDefined();
      expect(created.title).toBe(newEventData.title);

      const retrieved = service.findOne(created.id);
      expect(retrieved).toEqual(created);
    });

    it('should record organizerId when provided', () => {
      const dto = {
        title: 'Org Event',
        description: 'By organizer.',
        location: 'Hall A',
        eventDate: '2026-12-25T09:00:00.000Z',
        category: 'technology',
      };
      const created = service.create(dto, 6);
      expect(created.organizerId).toBe(6);
    });

    it('should throw BadRequestException if required field is missing', () => {
      const invalidData = {
        title: '',
        description: 'Missing title',
        location: 'Hall A',
        eventDate: '2026-12-20T10:00:00.000Z',
        category: 'technology',
      };

      expect(() => service.create(invalidData as any)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('update', () => {
    it('should update mutable fields of an existing event', () => {
      const updated = service.update('evt-101', { title: 'New Title', location: 'New Room' });
      expect(updated.title).toBe('New Title');
      expect(updated.location).toBe('New Room');
    });

    it('should throw NotFoundException for non-existent id', () => {
      expect(() => service.update('evt-999', { title: 'X' })).toThrow(NotFoundException);
    });
  });

  describe('setPublished', () => {
    it('should set isPublished to false (unpublish)', () => {
      const result = service.setPublished('evt-101', { isPublished: false });
      expect(result.isPublished).toBe(false);
    });

    it('should set isPublished to true (publish)', () => {
      const result = service.setPublished('evt-105', { isPublished: true });
      expect(result.isPublished).toBe(true);
    });

    it('should throw NotFoundException for non-existent id', () => {
      expect(() => service.setPublished('evt-999', { isPublished: true })).toThrow(NotFoundException);
    });
  });

  describe('authorization & session updates', () => {
    const adminUser = { id: 9, email: 'admin@campus.et', roles: ['admin'] };
    const org1 = { id: 6, email: 'organizer1@campus.et', roles: ['organizer'] };
    const org2 = { id: 7, email: 'organizer2@campus.et', roles: ['organizer'] };
    const student = { id: 8, email: 'student@campus.et', roles: ['student'] };

    it('hides unpublished evt-105 from student and non-owner, allows admin', () => {
      expect(() => service.findOneForViewer('evt-105', student)).toThrow(NotFoundException);
      expect(() => service.findOneForViewer('evt-105', org1)).toThrow(NotFoundException);
      expect(service.findOneForViewer('evt-105', adminUser).id).toBe('evt-105');
    });

    it('enforces EventPolicy.canManage on update and throws NotFoundException for non-owner', () => {
      expect(() =>
        service.update('evt-101', { title: 'Tampered' }, org2),
      ).toThrow(NotFoundException);

      const updated = service.update('evt-101', { title: 'Owner Updated' }, org1);
      expect(updated.title).toBe('Owner Updated');
    });

    it('updates a session when caller owns parent event or is admin, and rejects mismatches with 404', () => {
      const updated = service.updateSession(
        'evt-101',
        'ses-201',
        { title: 'Updated Keynote', room: 'Room 999' },
        org1,
      );
      expect(updated.title).toBe('Updated Keynote');
      expect(updated.room).toBe('Room 999');

      // Wrong organizer -> 404
      expect(() =>
        service.updateSession('evt-101', 'ses-201', { title: 'No' }, org2),
      ).toThrow(NotFoundException);

      // Session belongs to evt-102, not evt-101 -> 404
      expect(() =>
        service.updateSession('evt-101', 'ses-203', { title: 'Cross' }, adminUser),
      ).toThrow(NotFoundException);
    });

    it('triggers MailService.sendEventUpdated when admin edits an organizer event', async () => {
      const mockUsers = {
        findById: vi.fn().mockResolvedValue({
          id: 6,
          email: 'organizer1@campus.et',
          roles: ['organizer'],
        }),
      } as unknown as UsersService;
      const mockMail = {
        sendEventUpdated: vi.fn().mockResolvedValue({ sent: true }),
      } as unknown as MailService;

      const wiredService = new EventsService(
        new EventPolicy(),
        mockUsers,
        mockMail,
      );

      const updated = wiredService.update(
        'evt-101',
        { title: 'Admin Edited Title' },
        adminUser,
      );
      expect(updated.title).toBe('Admin Edited Title');

      // Allow fire-and-forget async notification promise to resolve
      await vi.waitFor(() => {
        expect(mockMail.sendEventUpdated).toHaveBeenCalledWith(
          'organizer1@campus.et',
          'Admin Edited Title',
        );
      });
    });
  });
});
