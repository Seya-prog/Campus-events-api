import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventOwnershipGuard } from '../common/guards/event-ownership.guard.js';
import { EventPolicy } from '../common/policies/event.policy.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

describe('EventsController', () => {
  let controller: EventsController;
  let service: EventsService;

  const mockResponse = () => {
    const res: Partial<Response> = {};
    res.setHeader = vi.fn().mockReturnValue(res);
    return res as Response;
  };

  /** Fake req with an admin user so ownership guard passes */
  const mockAdminReq = () => ({
    user: { id: 9, email: 'admin@campus.et', roles: ['admin'] },
    params: {},
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        {
          provide: EventsService,
          useValue: {
            findAll: vi.fn().mockReturnValue({
              items: [],
              total: 0,
              page: 1,
              limit: 5,
              totalPages: 0,
            }),
            findUpcoming: vi.fn().mockReturnValue([]),
            findPublished: vi.fn().mockReturnValue([]),
            findOne: vi.fn().mockReturnValue({ id: 'evt-101', organizerId: 9 }),
            findSessionsByEventId: vi.fn().mockReturnValue([]),
            findSession: vi.fn().mockReturnValue({ id: 'ses-201' }),
            create: vi.fn().mockReturnValue({ id: 'evt-101' }),
            update: vi.fn().mockReturnValue({ id: 'evt-101' }),
            setPublished: vi.fn().mockReturnValue({ id: 'evt-101', isPublished: true }),
            remove: vi.fn(),
          },
        },
        EventPolicy,
        {
          provide: EventOwnershipGuard,
          useValue: { canActivate: vi.fn().mockReturnValue(true) },
        },
        Reflector,
      ],
    }).compile();

    controller = module.get<EventsController>(EventsController);
    service = module.get<EventsService>(EventsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call service.findAll and set X-Total-Count header', () => {
      const res = mockResponse();
      const query = { page: 1, limit: 5 };
      const result = controller.findAll(query, res);

      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(res.setHeader).toHaveBeenCalledWith('X-Total-Count', '0');
      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 5,
        totalPages: 0,
      });
    });
  });

  describe('findUpcoming', () => {
    it('should call service.findUpcoming', () => {
      controller.findUpcoming();
      expect(service.findUpcoming).toHaveBeenCalled();
    });
  });

  describe('findPublished', () => {
    it('should call service.findPublished', () => {
      controller.findPublished();
      expect(service.findPublished).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should call service.findOne with id', () => {
      controller.findOne('evt-101');
      expect(service.findOne).toHaveBeenCalledWith('evt-101');
    });
  });

  describe('findSessions', () => {
    it('should call service.findSessionsByEventId with id', () => {
      controller.findSessions('evt-101');
      expect(service.findSessionsByEventId).toHaveBeenCalledWith('evt-101');
    });
  });

  describe('findSession', () => {
    it('should call service.findSession with id and sessionId', () => {
      controller.findSession('evt-101', 'ses-201');
      expect(service.findSession).toHaveBeenCalledWith('evt-101', 'ses-201');
    });
  });

  describe('findPageExample', () => {
    it('should return received page and success message', () => {
      const result = controller.findPageExample(2);
      expect(result).toEqual({
        page: 2,
        message: 'Page received successfully',
      });
    });
  });

  describe('create', () => {
    it('should call service.create with body and organizerId from req.user', () => {
      const body = {
        title: 'New Event',
        description: 'Description',
        location: 'Location',
        eventDate: '2026-12-04T09:00:00.000Z',
        category: 'technology',
      };
      const req = mockAdminReq() as any;
      controller.create(body, req);
      expect(service.create).toHaveBeenCalledWith(body, 9);
    });
  });

  describe('update', () => {
    it('should call service.update with id and body', () => {
      const body = { title: 'Updated title' };
      controller.update('evt-101', body);
      expect(service.update).toHaveBeenCalledWith('evt-101', body);
    });
  });

  describe('setPublished', () => {
    it('should call service.setPublished with id and body', () => {
      const body = { isPublished: true };
      controller.setPublished('evt-101', body);
      expect(service.setPublished).toHaveBeenCalledWith('evt-101', body);
    });
  });

  describe('remove', () => {
    it('should call service.remove with id', () => {
      controller.remove('evt-101');
      expect(service.remove).toHaveBeenCalledWith('evt-101');
    });
  });
});
