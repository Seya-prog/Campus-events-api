import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import type { UsersService } from '../users/users.service.js';

describe('AuthService', () => {
  let authService: AuthService;
  let mockUsersService: Partial<UsersService>;
  let mockJwtService: Partial<JwtService>;
  let mockConfigService: Partial<ConfigService>;

  beforeEach(() => {
    mockUsersService = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      setRefreshHash: vi.fn().mockResolvedValue(undefined),
    };

    mockJwtService = {
      signAsync: vi.fn(),
      verifyAsync: vi.fn(),
    };

    mockConfigService = {
      getOrThrow: vi.fn((key: string) => {
        if (key === 'JWT_ACCESS_SECRET') return 'access-secret-key-12345';
        if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret-key-12345';
        return 'test-secret';
      }),
    };

    authService = new AuthService(
      mockUsersService as UsersService,
      mockJwtService as JwtService,
      mockConfigService as ConfigService,
    );
  });

  it('should be defined', () => {
    expect(authService).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user safely without returning passwordHash or refreshHash', async () => {
      vi.mocked(mockUsersService.findByEmail!).mockResolvedValue(undefined);
      vi.mocked(mockUsersService.create!).mockResolvedValue({
        id: 1,
        email: 'almaz@example.et',
        passwordHash: 'argon_hash_value',
        roles: ['customer'],
        refreshHash: null,
      });

      const result = await authService.register({
        email: 'almaz@example.et',
        password: 'Password123!',
      });

      expect(result).toEqual({
        id: 1,
        email: 'almaz@example.et',
        roles: ['customer'],
      });
      expect((result as any).passwordHash).toBeUndefined();
      expect((result as any).refreshHash).toBeUndefined();
    });

    it('should throw ConflictException if email is already registered', async () => {
      vi.mocked(mockUsersService.findByEmail!).mockResolvedValue({
        id: 1,
        email: 'existing@example.et',
        passwordHash: 'hash',
        roles: ['customer'],
        refreshHash: null,
      });

      await expect(
        authService.register({
          email: 'existing@example.et',
          password: 'Password123!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('should authenticate user and return tokens', async () => {
      const passwordHash = await argon2.hash('Password123!');
      vi.mocked(mockUsersService.findByEmail!).mockResolvedValue({
        id: 1,
        email: 'almaz@example.et',
        passwordHash,
        roles: ['customer'],
        refreshHash: null,
      });

      vi.mocked(mockJwtService.signAsync!)
        .mockResolvedValueOnce('mock_access_token' as never)
        .mockResolvedValueOnce('mock_refresh_token' as never);

      const tokens = await authService.login({
        email: 'almaz@example.et',
        password: 'Password123!',
      });

      expect(tokens).toEqual({
        accessToken: 'mock_access_token',
        refreshToken: 'mock_refresh_token',
      });
      expect(mockUsersService.setRefreshHash).toHaveBeenCalledWith(
        1,
        expect.any(String),
      );
    });

    it('should throw UnauthorizedException on wrong password', async () => {
      const passwordHash = await argon2.hash('CorrectPassword123!');
      vi.mocked(mockUsersService.findByEmail!).mockResolvedValue({
        id: 1,
        email: 'almaz@example.et',
        passwordHash,
        roles: ['customer'],
        refreshHash: null,
      });

      await expect(
        authService.login({
          email: 'almaz@example.et',
          password: 'WrongPassword123!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw the identical UnauthorizedException on unknown email to prevent enumeration', async () => {
      vi.mocked(mockUsersService.findByEmail!).mockResolvedValue(undefined);

      await expect(
        authService.login({
          email: 'unknown@example.et',
          password: 'Password123!',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    });
  });

  describe('refresh', () => {
    it('should rotate tokens when given a valid refresh token', async () => {
      const storedRefreshHash = await argon2.hash('valid_refresh_token');

      vi.mocked(mockJwtService.verifyAsync!).mockResolvedValue({ sub: 1 });
      vi.mocked(mockUsersService.findById!).mockResolvedValue({
        id: 1,
        email: 'almaz@example.et',
        passwordHash: 'hash',
        roles: ['customer'],
        refreshHash: storedRefreshHash,
      });

      vi.mocked(mockJwtService.signAsync!)
        .mockResolvedValueOnce('new_access_token' as never)
        .mockResolvedValueOnce('new_refresh_token' as never);

      const result = await authService.refresh('valid_refresh_token');

      expect(result).toEqual({
        accessToken: 'new_access_token',
        refreshToken: 'new_refresh_token',
      });
      expect(mockUsersService.setRefreshHash).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if refresh token is rejected by jwt.verify', async () => {
      vi.mocked(mockJwtService.verifyAsync!).mockRejectedValue(new Error('Expired'));

      await expect(authService.refresh('invalid_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if refresh hash does not match (reuse attempt)', async () => {
      const otherHash = await argon2.hash('different_token');

      vi.mocked(mockJwtService.verifyAsync!).mockResolvedValue({ sub: 1 });
      vi.mocked(mockUsersService.findById!).mockResolvedValue({
        id: 1,
        email: 'almaz@example.et',
        passwordHash: 'hash',
        roles: ['customer'],
        refreshHash: otherHash,
      });

      await expect(authService.refresh('old_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout', () => {
    it('should clear user refresh hash and return logged out message', async () => {
      const result = await authService.logout(1);

      expect(mockUsersService.setRefreshHash).toHaveBeenCalledWith(1, null);
      expect(result).toEqual({ message: 'Logged out' });
    });
  });
});
