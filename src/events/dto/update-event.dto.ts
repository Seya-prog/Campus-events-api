import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsISO8601, IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateEventDto {
  @ApiPropertyOptional({ example: 'Updated Hackathon 2026', description: 'New event title' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ApiPropertyOptional({ example: 'Updated description.', description: 'New event description' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;

  @ApiPropertyOptional({ example: 'Lab 4, Block B', description: 'New venue' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  location?: string;

  @ApiPropertyOptional({ example: '2026-12-20T09:00:00.000Z', description: 'New event date (ISO 8601)' })
  @IsOptional()
  @IsISO8601()
  eventDate?: string;

  @ApiPropertyOptional({ example: 'sports', description: 'New category' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  category?: string;
}
