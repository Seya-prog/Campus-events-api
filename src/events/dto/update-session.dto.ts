import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateSessionDto {
  @ApiPropertyOptional({
    example: 'Keynote: Cloud Native Architecture (Updated)',
    description: 'Updated session title',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ApiPropertyOptional({
    example: '2026-12-04T09:30:00.000Z',
    description: 'Updated start time (ISO 8601)',
  })
  @IsOptional()
  @IsISO8601()
  startsAt?: string;

  @ApiPropertyOptional({
    example: '2026-12-04T10:45:00.000Z',
    description: 'Updated end time (ISO 8601)',
  })
  @IsOptional()
  @IsISO8601()
  endsAt?: string;

  @ApiPropertyOptional({
    example: 'Room 205',
    description: 'Updated room name',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  room?: string;
}
