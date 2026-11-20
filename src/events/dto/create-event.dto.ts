import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateEventDto {
  @ApiPropertyOptional({
    example: 'evt-107',
    description: 'Unique event identifier (automatically generated if omitted)',
  })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({
    example: 'Campus Hackathon 2026',
    description: 'Title of the event',
  })
  @IsString()
  @IsNotEmpty({ message: 'title should not be empty' })
  title: string;

  @ApiProperty({
    example: 'Annual 24-hour hackathon for building innovative campus solutions.',
    description: 'Detailed description of the event',
  })
  @IsString()
  @IsNotEmpty({ message: 'description should not be empty' })
  description: string;

  @ApiProperty({
    example: 'Student Innovation Center, Hall A',
    description: 'Campus venue or physical location',
  })
  @IsString()
  @IsNotEmpty({ message: 'location should not be empty' })
  location: string;

  @ApiProperty({
    example: '2026-12-15T09:00:00.000Z',
    description: 'ISO 8601 formatted event start date and time',
  })
  @IsISO8601({}, { message: 'eventDate must be a valid ISO 8601 date string' })
  @IsNotEmpty({ message: 'eventDate should not be empty' })
  eventDate: string;

  @ApiProperty({
    example: 'technology',
    description: 'Event category (e.g. technology, career, arts, sports)',
  })
  @IsString()
  @IsNotEmpty({ message: 'category should not be empty' })
  category: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Publication status of the event (defaults to true)',
  })
  @IsOptional()
  @IsBoolean({ message: 'isPublished must be a boolean value' })
  isPublished?: boolean;
}
