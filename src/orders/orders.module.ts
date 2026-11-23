import { Module } from '@nestjs/common';
import { OrderPolicy } from '../common/policies/order.policy.js';
import { OrderPolicyGuard } from '../common/guards/order-policy.guard.js';
import { OrderOwnershipGuard } from '../common/guards/order-ownership.guard.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  controllers: [OrdersController],
  providers: [
    OrdersService,
    OrderPolicy,
    OrderPolicyGuard,
    OrderOwnershipGuard,
  ],
  exports: [OrdersService, OrderPolicy, OrderPolicyGuard, OrderOwnershipGuard],
})
export class OrdersModule {}
