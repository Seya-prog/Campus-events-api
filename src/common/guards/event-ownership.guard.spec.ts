import { ExecutionContext, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Event } from '../../events/entities/event.entity.js';
import type { EventsService } from '../../events/events.service.js';
import { EventPolicy } from '../policies/event.policy.js';
import { EventOwnershipGuard } from './event-ownership.guard.js';

describe('EventOwnershipGuard', () => {
  let guard: EventOwnershipGuard;
  let reflector: Reflector;
  let mockEventsService: Partial<EventsService>;

  const evt101: Event = {
    id: 'evt-101',
    title: 'Cloud Computing',
    description: 'Workshop',
    location: 'Room 2',
    eventDate: '2026-12-04T09:00:00.000Z',
    category: 'technology',
    isPublished: true,
    organizerId: 6,
  };

  beforeEach(() => {
    reflector = new Reflector();
    mockEventsService = {
      findOne: vi.fn().mockReturnValue(evt101),
    };
    guard = new EventOwnershipGuard(
      reflector,
      mockEventsService as EventsService,
      new EventPolicy(),
    );
  });

  const makeContext = (user: any, id = 'evt-101'): ExecutionContext =>
    ({
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user, params: { id } }),
      }),
    }) as unknown as ExecutionContext;

  it('allows admin and owning organizer', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue('update');

    await expect(
      guard.canActivate(makeContext({ id: 9, roles: ['admin'] })),
    ).resolves.toBe(true);
    await expect(
      guard.canActivate(makeContext({ id: 6, roles: ['organizer'] })),
    ).resolves.toBe(true);
  });

  it('throws NotFoundException (404) when non-owner organizer attempts to manage event', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue('update');

    await expect(
      guard.canActivate(makeContext({ id: 7, roles: ['organizer'] })),
    ).rejects.toThrow(new NotFoundException("Event with ID 'evt-101' not found"));
  });
});
