import { NotFoundException, type ExecutionContext } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderOwnershipGuard } from './order-ownership.guard.js';
import type { OrdersService } from '../../orders/orders.service.js';
import type { Order } from '../../orders/entities/order.entity.js';

describe('OrderOwnershipGuard', () => {
  let guard: OrderOwnershipGuard;
  let mockOrdersService: Partial<OrdersService>;

  const sampleOrder: Order = {
    id: 1,
    customerId: 1,
    restaurantId: 101,
    items: [],
    total: 100,
    status: 'PENDING',
    createdAt: '2026-11-23T10:00:00.000Z',
  };

  beforeEach(() => {
    mockOrdersService = {
      findOne: vi.fn().mockResolvedValue(sampleOrder),
    };

    guard = new OrderOwnershipGuard(mockOrdersService as OrdersService);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('allows staff to bypass ownership check', async () => {
    const mockReq: any = {
      params: { id: '1' },
      user: { id: 99, roles: ['staff'] },
    };

    const context = {
      switchToHttp: vi.fn().mockReturnValue({
        getRequest: vi.fn().mockReturnValue(mockReq),
      }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('allows owner customer to access their own order and caches req.order', async () => {
    const mockReq: any = {
      params: { id: '1' },
      user: { id: 1, roles: ['customer'] }, // owner
    };

    const context = {
      switchToHttp: vi.fn().mockReturnValue({
        getRequest: vi.fn().mockReturnValue(mockReq),
      }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    expect(mockReq.order).toEqual(sampleOrder);
  });

  it('throws NotFoundException (404) for stranger customer', async () => {
    const mockReq: any = {
      params: { id: '1' },
      user: { id: 2, roles: ['customer'] }, // stranger
    };

    const context = {
      switchToHttp: vi.fn().mockReturnValue({
        getRequest: vi.fn().mockReturnValue(mockReq),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      new NotFoundException('Order 1 not found'),
    );
  });
});
