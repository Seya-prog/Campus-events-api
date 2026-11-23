import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CheckPolicy } from '../common/decorators/check-policy.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { OrderPolicyGuard } from '../common/guards/order-policy.guard.js';
import { type AuthUser } from '../common/policies/order.policy.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { Order } from './entities/order.entity.js';
import { OrdersService } from './orders.service.js';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({
    summary: 'List accessible orders',
    description:
      'Filters orders based on caller identity: customers see their own, couriers see assigned, restaurants see theirs, staff see all.',
  })
  @ApiResponse({ status: 200, description: 'Filtered orders array', type: [Order] })
  findAll(@Req() req: Request & { user: AuthUser }): Promise<Order[]> {
    return this.ordersService.findAll(req.user);
  }

  @Post()
  @Roles('customer')
  @ApiOperation({
    summary: 'Create a new order',
    description: 'Requires customer role. Order starts in PENDING status.',
  })
  @ApiResponse({ status: 201, description: 'Order created', type: Order })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  create(
    @Req() req: Request & { user: AuthUser },
    @Body() dto: CreateOrderDto,
  ): Promise<Order> {
    return this.ordersService.create(req.user.id, dto);
  }

  @Get(':id')
  @UseGuards(OrderPolicyGuard)
  @CheckPolicy('read')
  @ApiOperation({
    summary: 'Read a specific order',
    description:
      'Policy-protected: allowed for owner, assigned courier, restaurant, or staff. Returns 404 for strangers to prevent existence enumeration.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'Order ID' })
  @ApiResponse({ status: 200, description: 'Order details', type: Order })
  @ApiResponse({ status: 404, description: 'Order not found' })
  findOne(@Req() req: Request & { order: Order }): Order {
    return req.order;
  }

  @Delete(':id')
  @UseGuards(OrderPolicyGuard)
  @CheckPolicy('cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel an order',
    description:
      'Allowed for owner while PENDING, or staff. Rejected with 404 if caller has no right, or 409 if DELIVERED.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'Order ID to cancel' })
  @ApiResponse({ status: 200, description: 'Order cancelled', type: Order })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @ApiResponse({ status: 409, description: 'Delivered orders cannot be cancelled' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: AuthUser },
  ): Promise<Order> {
    return this.ordersService.cancel(id, req.user);
  }

  @Patch(':id/status')
  @Roles('courier', 'staff')
  @UseGuards(OrderPolicyGuard)
  @CheckPolicy('updateStatus')
  @ApiOperation({
    summary: 'Update order delivery status',
    description:
      'Requires courier or staff role, plus policy check (assigned courier moving PREPARING or ON_THE_WAY).',
  })
  @ApiParam({ name: 'id', example: 2, description: 'Order ID' })
  @ApiResponse({ status: 200, description: 'Order status updated', type: Order })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<Order> {
    return this.ordersService.updateStatus(id, dto.status);
  }
}
