import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImVtYWlsIjoiYWxtYXpAZXhhbXBsZS5ldCIsInJvbGVzIjpbImN1c3RvbWVyIl0sImlhdCI6MTc5NTE3NzQ2NSwiZXhwIjoxNzk1MTc4MzY1fQ.rO1tGLAIRfOpXLn1s3mWPcIVvLCNHboVyNy6xH9LJIM',
    description:
      'JWT access token (valid for 15 minutes). Provide this in Authorization: Bearer <token> header for protected routes.',
  })
  accessToken: string;

  @ApiProperty({
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImlhdCI6MTc5NTE3NzQ2NSwiZXhwIjoxNzk1NzgyMjY1fQ.qNPxXanVmiFWGP2wDdPGs24XKFWccHYY1phD1FNp7vk',
    description:
      'JWT refresh token (valid for 7 days). Present this at POST /api/auth/refresh to rotate both tokens.',
  })
  refreshToken: string;
}
