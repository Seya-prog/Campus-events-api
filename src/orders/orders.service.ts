import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/policies/order.policy.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import { Order, type OrderStatus } from './entities/order.entity.js';

@Injectable()
export class OrdersService {
  private orders: Order[] = [
    {
      id: 1,
      customerId: 1, // Almaz
      courierId: 3,
      restaurantId: 101,
      items: [{ name: 'Tibs Firfir', quantity: 2, price: 250 }],
      total: 500,
      status: 'PENDING',
      createdAt: '2026-11-23T10:00:00.000Z',
    },
    {
      id: 2,
      customerId: 1, // Almaz
      courierId: 3,
      restaurantId: 101,
      items: [{ name: 'Doro Wat', quantity: 1, price: 350 }],
      total: 350,
      status: 'ON_THE_WAY',
      createdAt: '2026-11-23T11:00:00.000Z',
    },
    {
      id: 3,
      customerId: 1, // Almaz
      courierId: 3,
      restaurantId: 101,
      items: [{ name: 'Shiro Tegabino', quantity: 1, price: 180 }],
      total: 180,
      status: 'DELIVERED',
      createdAt: '2026-11-23T09:00:00.000Z',
    },
    {
      id: 4,
      customerId: 2, // Dawit
      courierId: 3,
      restaurantId: 101,
      items: [{ name: 'Beyaynetu', quantity: 2, price: 200 }],
      total: 400,
      status: 'PENDING',
      createdAt: '2026-11-23T11:30:00.000Z',
    },
    {
      id: 5,
      customerId: 2, // Dawit
      courierId: 3,
      restaurantId: 101,
      items: [{ name: 'Kitfo Special', quantity: 1, price: 420 }],
      total: 420,
      status: 'PREPARING',
      createdAt: '2026-11-23T12:00:00.000Z',
    },
  ];

  private nextId = 6;

  async findAll(user: AuthUser): Promise<Order[]> {
    if (user.roles?.includes('staff')) {
      return [...this.orders];
    }
    if (user.roles?.includes('courier')) {
      return this.orders.filter((o) => o.courierId === user.id);
    }
    if (user.roles?.includes('restaurant')) {
      return this.orders.filter((o) => o.restaurantId === user.restaurantId);
    }
    // Default to customer role: return only own orders
    return this.orders.filter((o) => o.customerId === user.id);
  }

  async findOne(id: number): Promise<Order> {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    return order;
  }

  async create(customerId: number, dto: CreateOrderDto): Promise<Order> {
    const total = dto.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    const order: Order = {
      id: this.nextId++,
      customerId,
      restaurantId: dto.restaurantId,
      items: dto.items,
      total,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    this.orders.push(order);
    return order;
  }

  async cancel(id: number, _user?: AuthUser): Promise<Order> {
    const order = await this.findOne(id);

    // Business invariant check: DELIVERED orders cannot be cancelled
    if (order.status === 'DELIVERED') {
      throw new ConflictException('Delivered orders cannot be cancelled');
    }

    order.status = 'CANCELLED';
    return order;
  }

  async updateStatus(id: number, status: OrderStatus): Promise<Order> {
    const order = await this.findOne(id);
    order.status = status;
    return order;
  }
}
