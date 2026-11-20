import { ApiProperty } from '@nestjs/swagger';

export class UserProfileDto {
  @ApiProperty({
    example: 1,
    description: 'Unique user identifier',
  })
  id: number;

  @ApiProperty({
    example: 'almaz@example.et',
    description: 'Registered user email address',
  })
  email: string;

  @ApiProperty({
    example: ['customer'],
    description: 'Array of roles assigned to the user',
  })
  roles: string[];
}
