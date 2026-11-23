import { Injectable, OnModuleInit } from '@nestjs/common';
import * as argon2 from 'argon2';

export const ROLES = [
  'customer',
  'courier',
  'restaurant',
  'staff',
  'organizer',
  'admin',
] as const;
export type Role = (typeof ROLES)[number];

export interface User {
  readonly id: number;
  email: string;
  passwordHash: string;
  roles: Role[];
  restaurantId?: number;
  refreshHash: string | null;
}

@Injectable()
export class UsersService implements OnModuleInit {
  private users: User[] = [];
  private nextId = 1;

  async onModuleInit() {
    // Seed default classroom demo users covering all roles
    if (this.users.length === 0) {
      const passwordHash = await argon2.hash('Password123!');

      // 1. Customer 1 (Almaz)
      this.users.push({
        id: this.nextId++,
        email: 'almaz@example.et',
        passwordHash,
        roles: ['customer'],
        refreshHash: null,
      });

      // 2. Customer 2 (Dawit)
      this.users.push({
        id: this.nextId++,
        email: 'dawit@example.et',
        passwordHash,
        roles: ['customer'],
        refreshHash: null,
      });

      // 3. Courier
      this.users.push({
        id: this.nextId++,
        email: 'courier@example.et',
        passwordHash,
        roles: ['courier'],
        refreshHash: null,
      });

      // 4. Restaurant Owner
      this.users.push({
        id: this.nextId++,
        email: 'restaurant@example.et',
        passwordHash,
        roles: ['restaurant'],
        restaurantId: 101,
        refreshHash: null,
      });

      // 5. Staff / Admin (has staff, organizer, admin permissions)
      this.users.push({
        id: this.nextId++,
        email: 'staff@example.et',
        passwordHash,
        roles: ['staff', 'organizer', 'admin'],
        refreshHash: null,
      });
    }
  }

  async findByEmail(email: string): Promise<User | undefined> {
    return this.users.find((user) => user.email === email);
  }

  async findById(id: number): Promise<User | undefined> {
    return this.users.find((user) => user.id === id);
  }

  async create(data: {
    email: string;
    passwordHash: string;
    roles?: Role[];
    restaurantId?: number;
  }): Promise<User> {
    const user: User = {
      id: this.nextId++,
      email: data.email,
      passwordHash: data.passwordHash,
      roles: data.roles ?? ['customer'],
      restaurantId: data.restaurantId,
      refreshHash: null,
    };

    this.users.push(user);
    return user;
  }

  async setRefreshHash(
    id: number,
    hash: string | null,
  ): Promise<void> {
    const user = await this.findById(id);
    if (user) {
      user.refreshHash = hash;
    }
  }
}
