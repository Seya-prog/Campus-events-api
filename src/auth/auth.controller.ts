import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshDto } from './dto/refresh.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { UserProfileDto } from './dto/user-profile.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
    description:
      'Registers a customer with email and password, hashing the password with Argon2.',
  })
  @ApiResponse({
    status: 201,
    description: 'User successfully registered (safe object returned)',
    type: UserProfileDto,
  })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login with credentials',
    description:
      'Authenticates user and returns an accessToken (15m) and a refreshToken (7d).',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully authenticated, returns token pair',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh token rotation',
    description:
      'Presents a valid refresh token to rotate both access and refresh tokens.',
  })
  @ApiResponse({
    status: 200,
    description: 'Tokens rotated successfully',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid or reused refresh token' })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({
    summary: 'Get current authenticated user profile',
    description: 'Requires a valid Bearer token in the Authorization header.',
  })
  @ApiResponse({
    status: 200,
    description: 'Authenticated user profile',
    type: UserProfileDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Missing, invalid, or expired Bearer token',
  })
  getMe(
    @Req()
    req: {
      user: {
        id: number;
        email: string;
        roles: string[];
      };
    },
  ) {
    return req.user;
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Logout user',
    description:
      'Clears the user refresh hash in the server, preventing further token refreshes.',
  })
  @ApiResponse({ status: 200, description: 'Successfully logged out' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  logout(
    @Req()
    req: {
      user: {
        id: number;
        email: string;
        roles: string[];
      };
    },
  ) {
    return this.authService.logout(req.user.id);
  }
}
