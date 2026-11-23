import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { OrdersService } from '../../orders/orders.service.js';
import type { Order } from '../../orders/entities/order.entity.js';

@Injectable()
export class OrderOwnershipGuard implements CanActivate {
  constructor(private readonly orders: OrdersService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request & { user: any; order: Order }>();
    const user = req.user;

    if (user?.roles?.includes('staff')) return true;

    const id = Number(req.params.id);
    const order = await this.orders.findOne(id);

    if (order.customerId !== user.id) {
      throw new NotFoundException(`Order ${id} not found`);
    }

    req.order = order;
    return true;
  }
}
