import { beforeEach, describe, expect, it } from 'vitest';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() => {
    service = new UsersService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('seeds users covering all roles (customer, courier, restaurant, staff)', async () => {
      await service.onModuleInit();

      const almaz = await service.findByEmail('almaz@example.et');
      expect(almaz).toBeDefined();
      expect(almaz?.roles).toEqual(['customer']);

      const dawit = await service.findByEmail('dawit@example.et');
      expect(dawit).toBeDefined();
      expect(dawit?.roles).toEqual(['customer']);

      const courier = await service.findByEmail('courier@example.et');
      expect(courier).toBeDefined();
      expect(courier?.roles).toEqual(['courier']);

      const restaurant = await service.findByEmail('restaurant@example.et');
      expect(restaurant).toBeDefined();
      expect(restaurant?.roles).toEqual(['restaurant']);
      expect(restaurant?.restaurantId).toBe(101);

      const staff = await service.findByEmail('staff@example.et');
      expect(staff).toBeDefined();
      expect(staff?.roles).toContain('staff');
    });
  });

  describe('create', () => {
    it('should create a new user with customer role and null refreshHash', async () => {
      const user = await service.create({
        email: 'test@example.com',
        passwordHash: 'hashed_password_123',
      });

      expect(user).toBeDefined();
      expect(user.id).toBe(1);
      expect(user.email).toBe('test@example.com');
      expect(user.passwordHash).toBe('hashed_password_123');
      expect(user.roles).toEqual(['customer']);
      expect(user.refreshHash).toBeNull();
    });

    it('should increment IDs for successive users', async () => {
      const user1 = await service.create({
        email: 'user1@example.com',
        passwordHash: 'hash1',
      });
      const user2 = await service.create({
        email: 'user2@example.com',
        passwordHash: 'hash2',
      });

      expect(user1.id).toBe(1);
      expect(user2.id).toBe(2);
    });
  });

  describe('findByEmail', () => {
    it('should return the user matching email', async () => {
      await service.create({
        email: 'findme@example.com',
        passwordHash: 'secret_hash',
      });

      const found = await service.findByEmail('findme@example.com');
      expect(found).toBeDefined();
      expect(found?.email).toBe('findme@example.com');
    });

    it('should return undefined if email is not found', async () => {
      const found = await service.findByEmail('missing@example.com');
      expect(found).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should return the user matching id', async () => {
      const created = await service.create({
        email: 'byid@example.com',
        passwordHash: 'secret_hash',
      });

      const found = await service.findById(created.id);
      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
    });

    it('should return undefined if id does not exist', async () => {
      const found = await service.findById(999);
      expect(found).toBeUndefined();
    });
  });

  describe('setRefreshHash', () => {
    it('should update the refreshHash of an existing user', async () => {
      const created = await service.create({
        email: 'refresh@example.com',
        passwordHash: 'secret_hash',
      });

      await service.setRefreshHash(created.id, 'new_refresh_hash');
      const updated = await service.findById(created.id);
      expect(updated?.refreshHash).toBe('new_refresh_hash');
    });

    it('should allow clearing refreshHash on logout (set to null)', async () => {
      const created = await service.create({
        email: 'logout@example.com',
        passwordHash: 'secret_hash',
      });

      await service.setRefreshHash(created.id, 'some_hash');
      await service.setRefreshHash(created.id, null);
      const updated = await service.findById(created.id);
      expect(updated?.refreshHash).toBeNull();
    });
  });
});
