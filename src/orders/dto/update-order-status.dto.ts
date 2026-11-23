import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import type { OrderStatus } from '../entities/order.entity.js';

export class UpdateOrderStatusDto {
  @ApiProperty({
    example: 'ON_THE_WAY',
    enum: ['PREPARING', 'ON_THE_WAY', 'DELIVERED'],
    description: 'New status for the assigned delivery order',
  })
  @IsIn(['PREPARING', 'ON_THE_WAY', 'DELIVERED'], {
    message: 'status must be one of: PREPARING, ON_THE_WAY, DELIVERED',
  })
  status: OrderStatus;
}
