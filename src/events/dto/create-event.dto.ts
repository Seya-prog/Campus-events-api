import { IsBoolean, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateEventDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @IsNotEmpty({ message: 'title should not be empty' })
  title: string;

  @IsString()
  @IsNotEmpty({ message: 'description should not be empty' })
  description: string;

  @IsString()
  @IsNotEmpty({ message: 'location should not be empty' })
  location: string;

  @IsISO8601({}, { message: 'eventDate must be a valid ISO 8601 date string' })
  @IsNotEmpty({ message: 'eventDate should not be empty' })
  eventDate: string;

  @IsString()
  @IsNotEmpty({ message: 'category should not be empty' })
  category: string;

  @IsOptional()
  @IsBoolean({ message: 'isPublished must be a boolean value' })
  isPublished?: boolean;
}

