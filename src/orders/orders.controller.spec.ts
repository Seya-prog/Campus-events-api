import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrdersController } from './orders.controller.js';
import type { OrdersService } from './orders.service.js';
import type { Order } from './entities/order.entity.js';
import type { AuthUser } from '../common/policies/order.policy.js';

describe('OrdersController', () => {
  let controller: OrdersController;
  let mockOrdersService: Partial<OrdersService>;

  const mockUser: AuthUser = { id: 1, email: 'almaz@example.et', roles: ['customer'] };
  const mockOrder: Order = {
    id: 1,
    customerId: 1,
    restaurantId: 101,
    items: [{ name: 'Tibs', quantity: 1, price: 250 }],
    total: 250,
    status: 'PENDING',
    createdAt: '2026-11-23T10:00:00.000Z',
  };

  beforeEach(() => {
    mockOrdersService = {
      findAll: vi.fn().mockResolvedValue([mockOrder]),
      findOne: vi.fn().mockResolvedValue(mockOrder),
      create: vi.fn().mockResolvedValue(mockOrder),
      cancel: vi.fn().mockResolvedValue({ ...mockOrder, status: 'CANCELLED' }),
      updateStatus: vi.fn().mockResolvedValue({ ...mockOrder, status: 'ON_THE_WAY' }),
    };

    controller = new OrdersController(mockOrdersService as OrdersService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('calls service.findAll with req.user', async () => {
      const req = { user: mockUser } as any;
      const result = await controller.findAll(req);
      expect(mockOrdersService.findAll).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual([mockOrder]);
    });
  });

  describe('create', () => {
    it('calls service.create with req.user.id and dto', async () => {
      const req = { user: mockUser } as any;
      const dto = {
        restaurantId: 101,
        items: [{ name: 'Tibs', quantity: 1, price: 250 }],
      };
      const result = await controller.create(req, dto);
      expect(mockOrdersService.create).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual(mockOrder);
    });
  });

  describe('findOne', () => {
    it('returns req.order attached by guard without duplicate query', () => {
      const req = { order: mockOrder } as any;
      const result = controller.findOne(req);
      expect(result).toEqual(mockOrder);
    });
  });

  describe('cancel', () => {
    it('calls service.cancel with id and req.user', async () => {
      const req = { user: mockUser } as any;
      const result = await controller.cancel(1, req);
      expect(mockOrdersService.cancel).toHaveBeenCalledWith(1, mockUser);
      expect(result.status).toBe('CANCELLED');
    });
  });

  describe('updateStatus', () => {
    it('calls service.updateStatus with id and status', async () => {
      const result = await controller.updateStatus(1, { status: 'ON_THE_WAY' });
      expect(mockOrdersService.updateStatus).toHaveBeenCalledWith(1, 'ON_THE_WAY');
      expect(result.status).toBe('ON_THE_WAY');
    });
  });
});
