import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, Min } from 'class-validator';

export class FindEventsQueryDto {
  @ApiPropertyOptional({
    example: 'technology',
    description: 'Filter events by category (e.g. technology, career, arts, sports)',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    example: 'Auditorium',
    description: 'Filter events by location substring',
  })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Filter events by publication status',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean({ message: 'isPublished must be a boolean (true or false)' })
  isPublished?: boolean;

  @ApiPropertyOptional({
    example: 'eventDate',
    enum: ['eventDate', 'title'],
    description: 'Sort field',
  })
  @IsOptional()
  @IsIn(['eventDate', 'title'], {
    message: 'sortBy must be one of: eventDate, title',
  })
  sortBy?: 'eventDate' | 'title';

  @ApiPropertyOptional({
    example: 'asc',
    enum: ['asc', 'desc'],
    description: 'Sort order',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'], {
    message: 'order must be either asc or desc',
  })
  order?: 'asc' | 'desc';

  @ApiPropertyOptional({
    example: 1,
    description: 'Page number for pagination (starts at 1)',
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  @Min(1, { message: 'page must be greater than or equal to 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    example: 5,
    description: 'Number of items per page',
    default: 5,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be greater than or equal to 1' })
  limit?: number = 5;

  @ApiPropertyOptional({
    example: 'Cloud',
    description: 'Search string matching event titles',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: '2026-11-01T00:00:00.000Z',
    description: 'Filter events occurring on or after this ISO 8601 date',
  })
  @IsOptional()
  @IsISO8601({}, { message: 'dateFrom must be a valid ISO 8601 date string' })
  dateFrom?: string;

  @ApiPropertyOptional({
    example: '2026-12-31T23:59:59.999Z',
    description: 'Filter events occurring on or before this ISO 8601 date',
  })
  @IsOptional()
  @IsISO8601({}, { message: 'dateTo must be a valid ISO 8601 date string' })
  dateTo?: string;
}
