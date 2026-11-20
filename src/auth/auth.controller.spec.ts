import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import type { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;
  let mockAuthService: Partial<AuthService>;

  beforeEach(() => {
    mockAuthService = {
      register: vi.fn().mockResolvedValue({
        id: 1,
        email: 'almaz@example.et',
        roles: ['customer'],
      }),
      login: vi.fn().mockResolvedValue({
        accessToken: 'access_123',
        refreshToken: 'refresh_123',
      }),
      refresh: vi.fn().mockResolvedValue({
        accessToken: 'new_access',
        refreshToken: 'new_refresh',
      }),
      logout: vi.fn().mockResolvedValue({ message: 'Logged out' }),
    };

    controller = new AuthController(mockAuthService as AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should call authService.register and return result', async () => {
      const dto = { email: 'almaz@example.et', password: 'Password123!' };
      const result = await controller.register(dto);

      expect(mockAuthService.register).toHaveBeenCalledWith(dto);
      expect(result).toEqual({
        id: 1,
        email: 'almaz@example.et',
        roles: ['customer'],
      });
    });
  });

  describe('login', () => {
    it('should call authService.login and return token pair', async () => {
      const dto = { email: 'almaz@example.et', password: 'Password123!' };
      const result = await controller.login(dto);

      expect(mockAuthService.login).toHaveBeenCalledWith(dto);
      expect(result).toEqual({
        accessToken: 'access_123',
        refreshToken: 'refresh_123',
      });
    });
  });

  describe('refresh', () => {
    it('should call authService.refresh with refreshToken', async () => {
      const result = await controller.refresh({ refreshToken: 'refresh_123' });

      expect(mockAuthService.refresh).toHaveBeenCalledWith('refresh_123');
      expect(result).toEqual({
        accessToken: 'new_access',
        refreshToken: 'new_refresh',
      });
    });
  });

  describe('getMe', () => {
    it('should return req.user from authenticated request', () => {
      const req = {
        user: {
          id: 1,
          email: 'almaz@example.et',
          roles: ['customer'],
        },
      };

      const result = controller.getMe(req);
      expect(result).toEqual({
        id: 1,
        email: 'almaz@example.et',
        roles: ['customer'],
      });
    });
  });

  describe('logout', () => {
    it('should call authService.logout with req.user.id', async () => {
      const req = {
        user: {
          id: 1,
          email: 'almaz@example.et',
          roles: ['customer'],
        },
      };

      const result = await controller.logout(req);
      expect(mockAuthService.logout).toHaveBeenCalledWith(1);
      expect(result).toEqual({ message: 'Logged out' });
    });
  });
});
