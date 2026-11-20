import { Injectable, OnModuleInit } from '@nestjs/common';
import * as argon2 from 'argon2';

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  roles: string[];
  refreshHash: string | null;
}

@Injectable()
export class UsersService implements OnModuleInit {
  private users: User[] = [];
  private nextId = 1;

  async onModuleInit() {
    // Seed default classroom demo user so Swagger UI login works immediately
    if (this.users.length === 0) {
      const passwordHash = await argon2.hash('Password123!');
      this.users.push({
        id: this.nextId++,
        email: 'almaz@example.et',
        passwordHash,
        roles: ['customer', 'organizer', 'admin'],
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
  }): Promise<User> {
    const user: User = {
      id: this.nextId++,
      email: data.email,
      passwordHash: data.passwordHash,
      roles: ['customer'],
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
