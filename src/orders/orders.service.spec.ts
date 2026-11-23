import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { OrdersService } from './orders.service.js';
import type { AuthUser } from '../common/policies/order.policy.js';

describe('OrdersService', () => {
  let service: OrdersService;

  const almaz: AuthUser = { id: 1, email: 'almaz@example.et', roles: ['customer'] };
  const dawit: AuthUser = { id: 2, email: 'dawit@example.et', roles: ['customer'] };
  const courier: AuthUser = { id: 3, email: 'courier@example.et', roles: ['courier'] };
  const restaurant: AuthUser = { id: 4, email: 'rest@example.et', roles: ['restaurant'], restaurantId: 101 };
  const staff: AuthUser = { id: 5, email: 'staff@example.et', roles: ['staff'] };

  beforeEach(() => {
    service = new OrdersService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll (Collection Filtering by Identity)', () => {
    it('returns only Almaz (Customer 1) orders (3 seeded orders)', async () => {
      const orders = await service.findAll(almaz);
      expect(orders).toHaveLength(3);
      expect(orders.every((o) => o.customerId === 1)).toBe(true);
    });

    it('returns only Dawit (Customer 2) orders (2 seeded orders)', async () => {
      const orders = await service.findAll(dawit);
      expect(orders).toHaveLength(2);
      expect(orders.every((o) => o.customerId === 2)).toBe(true);
    });

    it('returns all 5 orders for a staff member', async () => {
      const orders = await service.findAll(staff);
      expect(orders).toHaveLength(5);
    });

    it('returns orders assigned to courier', async () => {
      const orders = await service.findAll(courier);
      expect(orders.every((o) => o.courierId === 3)).toBe(true);
    });

    it('returns orders belonging to restaurant', async () => {
      const orders = await service.findAll(restaurant);
      expect(orders.every((o) => o.restaurantId === 101)).toBe(true);
    });
  });

  describe('findOne', () => {
    it('returns an order by id when found', async () => {
      const order = await service.findOne(1);
      expect(order).toBeDefined();
      expect(order.id).toBe(1);
    });

    it('throws NotFoundException when order does not exist', async () => {
      await expect(service.findOne(9999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a new order with PENDING status for the customer', async () => {
      const newOrder = await service.create(1, {
        restaurantId: 101,
        items: [{ name: 'Gomen', quantity: 2, price: 120 }],
      });

      expect(newOrder.id).toBeDefined();
      expect(newOrder.customerId).toBe(1);
      expect(newOrder.status).toBe('PENDING');
      expect(newOrder.total).toBe(240);
    });
  });

  describe('cancel', () => {
    it('cancels an order in PENDING status', async () => {
      const cancelled = await service.cancel(1, almaz);
      expect(cancelled.status).toBe('CANCELLED');
    });

    it('throws ConflictException (409) if the order is already DELIVERED (service invariant)', async () => {
      // Order 3 is DELIVERED
      await expect(service.cancel(3, almaz)).rejects.toThrow(ConflictException);
    });
  });

  describe('updateStatus', () => {
    it('updates order status', async () => {
      const updated = await service.updateStatus(1, 'PREPARING');
      expect(updated.status).toBe('PREPARING');
    });
  });
});
