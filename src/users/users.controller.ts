import { Controller, Get, NotFoundException, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Safe current user profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMe(
    @Req() req: Request & { user: { id?: number; userId?: number } },
  ) {
    const userId = req.user.userId ?? req.user.id!;
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      ...(user.name !== undefined ? { name: user.name } : {}),
      email: user.email,
      roles: user.roles,
    };
  }
}
