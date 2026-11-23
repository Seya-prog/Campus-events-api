import { NotFoundException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderPolicyGuard } from './order-policy.guard.js';
import type { OrdersService } from '../../orders/orders.service.js';
import type { OrderPolicy } from '../policies/order.policy.js';
import type { Order } from '../../orders/entities/order.entity.js';

describe('OrderPolicyGuard', () => {
  let guard: OrderPolicyGuard;
  let mockReflector: Partial<Reflector>;
  let mockOrdersService: Partial<OrdersService>;
  let mockPolicy: Partial<OrderPolicy>;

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
    mockReflector = {
      get: vi.fn(),
    };
    mockOrdersService = {
      findOne: vi.fn().mockResolvedValue(sampleOrder),
    };
    mockPolicy = {
      can: vi.fn(),
    };

    guard = new OrderPolicyGuard(
      mockReflector as Reflector,
      mockOrdersService as OrdersService,
      mockPolicy as OrderPolicy,
    );
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('returns true if no action is attached to handler', async () => {
    vi.mocked(mockReflector.get!).mockReturnValue(undefined);

    const context = {
      getHandler: vi.fn(),
      switchToHttp: vi.fn(),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('allows access and attaches req.order when policy allows', async () => {
    vi.mocked(mockReflector.get!).mockReturnValue('read');
    vi.mocked(mockPolicy.can!).mockReturnValue(true);

    const mockReq: any = {
      params: { id: '1' },
      user: { id: 1, roles: ['customer'] },
    };

    const context = {
      getHandler: vi.fn(),
      switchToHttp: vi.fn().mockReturnValue({
        getRequest: vi.fn().mockReturnValue(mockReq),
      }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    expect(mockReq.order).toEqual(sampleOrder);
  });

  it('throws NotFoundException (404) when policy refuses to protect resource existence', async () => {
    vi.mocked(mockReflector.get!).mockReturnValue('read');
    vi.mocked(mockPolicy.can!).mockReturnValue(false); // stranger access refused

    const mockReq: any = {
      params: { id: '1' },
      user: { id: 99, roles: ['customer'] }, // stranger
    };

    const context = {
      getHandler: vi.fn(),
      switchToHttp: vi.fn().mockReturnValue({
        getRequest: vi.fn().mockReturnValue(mockReq),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      new NotFoundException('Order 1 not found'),
    );
  });
});
