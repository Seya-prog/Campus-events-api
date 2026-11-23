import { beforeEach, describe, expect, it } from 'vitest';
import { OrderPolicy, type AuthUser } from './order.policy.js';
import type { Order } from '../../orders/entities/order.entity.js';

describe('OrderPolicy', () => {
  let policy: OrderPolicy;

  const almaz: AuthUser = { id: 1, email: 'almaz@example.et', roles: ['customer'] };
  const dawit: AuthUser = { id: 2, email: 'dawit@example.et', roles: ['customer'] };
  const courier3: AuthUser = { id: 3, email: 'courier@example.et', roles: ['courier'] };
  const otherCourier: AuthUser = { id: 9, email: 'other@example.et', roles: ['courier'] };
  const restaurant101: AuthUser = { id: 4, email: 'rest@example.et', roles: ['restaurant'], restaurantId: 101 };
  const otherRestaurant: AuthUser = { id: 8, email: 'other@example.et', roles: ['restaurant'], restaurantId: 999 };
  const staffUser: AuthUser = { id: 5, email: 'staff@example.et', roles: ['staff'] };

  const baseOrder: Order = {
    id: 10,
    customerId: 1, // Almaz
    courierId: 3,
    restaurantId: 101,
    items: [{ name: 'Tibs', quantity: 1, price: 250 }],
    total: 250,
    status: 'PENDING',
    createdAt: '2026-11-23T10:00:00.000Z',
  };

  beforeEach(() => {
    policy = new OrderPolicy();
  });

  it('should be defined', () => {
    expect(policy).toBeDefined();
  });

  describe('read action', () => {
    it('lets the customer owner read their own order', () => {
      expect(policy.can(almaz, 'read', baseOrder)).toBe(true);
    });

    it('REFUSAL: refuses another customer reading a private order', () => {
      expect(policy.can(dawit, 'read', baseOrder)).toBe(false);
    });

    it('lets the assigned courier read the order', () => {
      expect(policy.can(courier3, 'read', baseOrder)).toBe(true);
    });

    it('REFUSAL: refuses an unassigned courier reading the order', () => {
      expect(policy.can(otherCourier, 'read', baseOrder)).toBe(false);
    });

    it('lets the fulfilling restaurant read the order', () => {
      expect(policy.can(restaurant101, 'read', baseOrder)).toBe(true);
    });

    it('REFUSAL: refuses another restaurant reading the order', () => {
      expect(policy.can(otherRestaurant, 'read', baseOrder)).toBe(false);
    });

    it('lets staff bypass read and view any order', () => {
      expect(policy.can(staffUser, 'read', baseOrder)).toBe(true);
    });
  });

  describe('cancel action', () => {
    it('lets the customer owner cancel their own PENDING order', () => {
      const pendingOrder = { ...baseOrder, status: 'PENDING' as const };
      expect(policy.can(almaz, 'cancel', pendingOrder)).toBe(true);
    });

    it('REFUSAL: refuses cancellation by a stranger customer', () => {
      const pendingOrder = { ...baseOrder, status: 'PENDING' as const };
      expect(policy.can(dawit, 'cancel', pendingOrder)).toBe(false);
    });

    it('REFUSAL: refuses cancellation once the order is PREPARING', () => {
      const preparingOrder = { ...baseOrder, status: 'PREPARING' as const };
      expect(policy.can(almaz, 'cancel', preparingOrder)).toBe(false);
    });

    it('REFUSAL: refuses cancellation after the order is ON_THE_WAY', () => {
      const movingOrder = { ...baseOrder, status: 'ON_THE_WAY' as const };
      expect(policy.can(almaz, 'cancel', movingOrder)).toBe(false);
    });

    it('REFUSAL: refuses cancellation after the order is DELIVERED', () => {
      const deliveredOrder = { ...baseOrder, status: 'DELIVERED' as const };
      expect(policy.can(almaz, 'cancel', deliveredOrder)).toBe(false);
    });

    it('REFUSAL: refuses courier from cancelling an order', () => {
      expect(policy.can(courier3, 'cancel', baseOrder)).toBe(false);
    });

    it('lets staff bypass cancel rules on any order', () => {
      const movingOrder = { ...baseOrder, status: 'ON_THE_WAY' as const };
      expect(policy.can(staffUser, 'cancel', movingOrder)).toBe(true);
    });
  });

  describe('updateStatus action', () => {
    it('lets assigned courier update status when order is PREPARING', () => {
      const preparing = { ...baseOrder, status: 'PREPARING' as const };
      expect(policy.can(courier3, 'updateStatus', preparing)).toBe(true);
    });

    it('lets assigned courier update status when order is ON_THE_WAY', () => {
      const onTheWay = { ...baseOrder, status: 'ON_THE_WAY' as const };
      expect(policy.can(courier3, 'updateStatus', onTheWay)).toBe(true);
    });

    it('REFUSAL: refuses unassigned courier from updating status', () => {
      const onTheWay = { ...baseOrder, status: 'ON_THE_WAY' as const };
      expect(policy.can(otherCourier, 'updateStatus', onTheWay)).toBe(false);
    });

    it('REFUSAL: refuses assigned courier from updating status when PENDING (kitchen has not started)', () => {
      const pending = { ...baseOrder, status: 'PENDING' as const };
      expect(policy.can(courier3, 'updateStatus', pending)).toBe(false);
    });

    it('REFUSAL: refuses assigned courier from updating status once DELIVERED', () => {
      const delivered = { ...baseOrder, status: 'DELIVERED' as const };
      expect(policy.can(courier3, 'updateStatus', delivered)).toBe(false);
    });

    it('REFUSAL: refuses customer from updating delivery status', () => {
      const onTheWay = { ...baseOrder, status: 'ON_THE_WAY' as const };
      expect(policy.can(almaz, 'updateStatus', onTheWay)).toBe(false);
    });

    it('lets staff bypass status update rules', () => {
      expect(policy.can(staffUser, 'updateStatus', baseOrder)).toBe(true);
    });
  });
});
