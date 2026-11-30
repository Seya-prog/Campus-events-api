import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class PublishEventDto {
  @ApiProperty({ example: true, description: 'Set to true to publish, false to unpublish' })
  @IsBoolean()
  isPublished: boolean;
}
