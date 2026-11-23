import { Injectable } from '@nestjs/common';
import type { Order } from '../../orders/entities/order.entity.js';

export type OrderAction =
  | 'read'
  | 'cancel'
  | 'updateStatus';

export interface AuthUser {
  id: number;
  email: string;
  roles: string[];
  restaurantId?: number;
}

@Injectable()
export class OrderPolicy {
  can(user: AuthUser, action: OrderAction, order: Order): boolean {
    if (user.roles?.includes('staff')) return true;

    switch (action) {
      case 'read':
        return (
          order.customerId === user.id ||
          order.courierId === user.id ||
          (user.roles?.includes('restaurant') && user.restaurantId === order.restaurantId)
        );

      case 'cancel':
        return (
          order.customerId === user.id &&
          order.status === 'PENDING'
        );

      case 'updateStatus':
        return (
          order.courierId === user.id &&
          ['PREPARING', 'ON_THE_WAY'].includes(order.status)
        );

      default: {
        const unreachable: never = action;
        return unreachable;
      }
    }
  }
}
