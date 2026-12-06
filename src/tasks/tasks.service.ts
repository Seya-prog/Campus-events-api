import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { Task } from './entities/task.entity.js';

@Injectable()
export class TasksService {
  private readonly tasks: Task[] = [];

  private clone(task: Task): Task {
    return {
      id: task.id,
      title: task.title,
      ...(task.description !== undefined ? { description: task.description } : {}),
      ownerId: task.ownerId,
      createdAt: new Date(task.createdAt),
      updatedAt: new Date(task.updatedAt),
    };
  }

  create(ownerId: number, dto: CreateTaskDto): Task {
    const now = new Date();
    const task: Task = {
      id: randomUUID(),
      title: dto.title,
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ownerId,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.push(task);
    return this.clone(task);
  }

  findForUser(ownerId: number): Task[] {
    return this.tasks
      .filter((task) => task.ownerId === ownerId)
      .map((task) => this.clone(task));
  }

  findOneForUser(id: string, ownerId: number): Task {
    const task = this.tasks.find((t) => t.id === id && t.ownerId === ownerId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return this.clone(task);
  }

  updateForUser(id: string, ownerId: number, dto: UpdateTaskDto): Task {
    const task = this.tasks.find((t) => t.id === id && t.ownerId === ownerId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (dto.title !== undefined) {
      task.title = dto.title;
    }
    if (dto.description !== undefined) {
      task.description = dto.description;
    }
    task.updatedAt = new Date();

    return this.clone(task);
  }

  removeForUser(id: string, ownerId: number): Task {
    const index = this.tasks.findIndex((t) => t.id === id && t.ownerId === ownerId);
    if (index === -1) {
      throw new NotFoundException('Task not found');
    }

    const [removed] = this.tasks.splice(index, 1);
    return this.clone(removed);
  }

  findAll(): Task[] {
    return this.tasks.map((task) => this.clone(task));
  }
}
