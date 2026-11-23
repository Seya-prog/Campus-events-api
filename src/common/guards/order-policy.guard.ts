import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { POLICY_KEY } from '../decorators/check-policy.decorator.js';
import { OrderPolicy, type OrderAction } from '../policies/order.policy.js';
import { OrdersService } from '../../orders/orders.service.js';
import type { Order } from '../../orders/entities/order.entity.js';

@Injectable()
export class OrderPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const action = this.reflector.get<OrderAction>(
      POLICY_KEY,
      ctx.getHandler(),
    );
    if (!action) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user: any; order: Order }>();
    const id = Number(req.params.id);
    const order = await this.orders.findOne(id);

    if (!this.policy.can(req.user, action, order)) {
      // 403 vs 404 security rule: Return 404 when caller has no right to see if resource exists
      throw new NotFoundException(`Order ${id} not found`);
    }

    req.order = order; // reuse loaded order; do not query database twice
    return true;
  }
}
