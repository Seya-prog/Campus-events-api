import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, Min } from 'class-validator';

export class FindEventsQueryDto {
  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean({ message: 'isPublished must be a boolean (true or false)' })
  isPublished?: boolean;

  @IsOptional()
  @IsIn(['eventDate', 'title'], {
    message: 'sortBy must be one of: eventDate, title',
  })
  sortBy?: 'eventDate' | 'title';

  @IsOptional()
  @IsIn(['asc', 'desc'], {
    message: 'order must be either asc or desc',
  })
  order?: 'asc' | 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  @Min(1, { message: 'page must be greater than or equal to 1' })
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be greater than or equal to 1' })
  limit?: number = 5;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsISO8601({}, { message: 'dateFrom must be a valid ISO 8601 date string' })
  dateFrom?: string;

  @IsOptional()
  @IsISO8601({}, { message: 'dateTo must be a valid ISO 8601 date string' })
  dateTo?: string;
}

