import {
  ConflictException,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service.js';
import { UsersService, type User } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  private getAccessSecret(): string {
    try {
      return this.config.getOrThrow<string>('JWT_ACCESS_SECRET');
    } catch {
      return this.config.getOrThrow<string>('JWT_SECRET');
    }
  }

  private getRefreshSecret(): string {
    try {
      return this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    } catch {
      return this.getAccessSecret();
    }
  }

  private getAccessExpiresIn(): string {
    return this.config.get?.<string>('JWT_EXPIRES_IN') ?? '15m';
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.users.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.users.create({
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      email,
      passwordHash,
    });

    try {
      await this.mailService?.sendWelcomeEmail(user.email, dto.name ?? user.email);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Welcome email failed for ${user.email}: ${detail}`);
    }

    return {
      id: user.id,
      ...(user.name !== undefined ? { name: user.name } : {}),
      email: user.email,
      roles: user.roles,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);

    let passwordMatches = false;
    if (user) {
      passwordMatches = user.passwordHash.startsWith('$2')
        ? await bcrypt.compare(dto.password, user.passwordHash)
        : await argon2.verify(user.passwordHash, dto.password);
    }

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user);
  }

  private async issueTokens(user: User) {
    const accessPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.getAccessSecret(),
        expiresIn: this.getAccessExpiresIn() as `${number}${'s' | 'm' | 'h' | 'd'}`,
        algorithm: 'HS256',
      }),
      this.jwt.signAsync(
        { sub: user.id },
        {
          secret: this.getRefreshSecret(),
          expiresIn: '7d',
          algorithm: 'HS256',
        },
      ),
    ]);

    await this.users.setRefreshHash(
      user.id,
      await argon2.hash(refreshToken),
    );

    return { accessToken, refreshToken };
  }

  async refresh(presentedToken: string) {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number }>(
        presentedToken,
        {
          secret: this.getRefreshSecret(),
          algorithms: ['HS256'],
        },
      );

      const user = await this.users.findById(payload.sub);

      if (!user || !user.refreshHash) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const matches = await argon2.verify(
        user.refreshHash,
        presentedToken,
      );

      if (!matches) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      return this.issueTokens(user);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: number) {
    await this.users.setRefreshHash(userId, null);
    return { message: 'Logged out' };
  }
}
