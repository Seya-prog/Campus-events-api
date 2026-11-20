import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  MinLength,
} from 'class-validator';

export class RefreshDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImlhdCI6MTc5NTE3Mzg0MiwiZXhwIjoxNzk1Nzc4NjQyfQ...',
    description: 'JWT refresh token issued during login or previous token rotation',
  })
  @IsString()
  @MinLength(20)
  refreshToken!: string;
}
