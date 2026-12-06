import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Task {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'Prepare lab slides' })
  title!: string;

  @ApiPropertyOptional({ example: 'Cover NestJS guards and pipes' })
  description?: string;

  @ApiProperty({ example: 1 })
  ownerId!: number;

  @ApiProperty({ example: '2026-12-06T07:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-06T07:00:00.000Z' })
  updatedAt!: Date;
}
