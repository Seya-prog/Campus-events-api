import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type OrderStatus =
  | 'PENDING'
  | 'PREPARING'
  | 'ON_THE_WAY'
  | 'DELIVERED'
  | 'CANCELLED';

export class OrderItem {
  @ApiProperty({ example: 'Tibs Firfir', description: 'Item name' })
  name: string;

  @ApiProperty({ example: 2, description: 'Quantity ordered' })
  quantity: number;

  @ApiProperty({ example: 250, description: 'Unit price in ETB' })
  price: number;
}

export class Order {
  @ApiProperty({ example: 1, description: 'Unique order ID' })
  id: number;

  @ApiProperty({
    example: 1,
    description: 'ID of the customer who placed the order',
  })
  customerId: number;

  @ApiPropertyOptional({
    example: 3,
    description: 'ID of the assigned courier (if assigned)',
  })
  courierId?: number | null;

  @ApiProperty({
    example: 101,
    description: 'ID of the restaurant fulfilling the order',
  })
  restaurantId: number;

  @ApiProperty({ type: [OrderItem], description: 'List of ordered items' })
  items: OrderItem[];

  @ApiProperty({ example: 500, description: 'Total order cost' })
  total: number;

  @ApiProperty({
    example: 'PENDING',
    enum: ['PENDING', 'PREPARING', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'],
    description: 'Current delivery and fulfillment status',
  })
  status: OrderStatus;

  @ApiProperty({
    example: '2026-11-23T12:00:00.000Z',
    description: 'Order creation timestamp',
  })
  createdAt: string;
}
