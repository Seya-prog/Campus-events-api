import type { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JwtStrategy } from './jwt.strategy.js';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let mockConfigService: Partial<ConfigService>;

  beforeEach(() => {
    mockConfigService = {
      getOrThrow: vi.fn().mockReturnValue('test-jwt-access-secret-12345'),
    };
    strategy = new JwtStrategy(mockConfigService as ConfigService);
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  it('validate should return user object with id, email, and roles', async () => {
    const payload = {
      sub: 42,
      email: 'test@example.et',
      roles: ['customer', 'organizer'],
    };

    const user = await strategy.validate(payload);

    expect(user).toEqual({
      id: 42,
      email: 'test@example.et',
      roles: ['customer', 'organizer'],
    });
  });
});
