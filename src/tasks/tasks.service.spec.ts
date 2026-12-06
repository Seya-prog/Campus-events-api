import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { TasksService } from './tasks.service.js';

describe('TasksService', () => {
  let service: TasksService;

  beforeEach(() => {
    service = new TasksService();
  });

  it('should create a task owned by the given ownerId and return a plain copy', () => {
    const created = service.create(1, {
      title: 'Write tests',
      description: 'Unit and e2e tests',
    });

    expect(created.id).toBeDefined();
    expect(created.title).toBe('Write tests');
    expect(created.description).toBe('Unit and e2e tests');
    expect(created.ownerId).toBe(1);
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(created.updatedAt).toBeInstanceOf(Date);

    // Mutating the returned object must not mutate stored data
    created.title = 'Tampered';
    const fetched = service.findOneForUser(created.id, 1);
    expect(fetched.title).toBe('Write tests');
  });

  it('should return only tasks belonging to the caller in findForUser', () => {
    service.create(1, { title: 'User 1 task' });
    service.create(2, { title: 'User 2 task' });

    const mine = service.findForUser(1);
    expect(mine).toHaveLength(1);
    expect(mine[0].title).toBe('User 1 task');
  });

  it('should return 404 NotFoundException when another user accesses, updates, or deletes a task', () => {
    const task = service.create(1, { title: 'Private task' });

    expect(() => service.findOneForUser(task.id, 2)).toThrow(NotFoundException);
    expect(() => service.updateForUser(task.id, 2, { title: 'Hack' })).toThrow(
      NotFoundException,
    );
    expect(() => service.removeForUser(task.id, 2)).toThrow(NotFoundException);
  });

  it('should allow owner to update and delete their own task', () => {
    const task = service.create(1, { title: 'Initial title' });

    const updated = service.updateForUser(task.id, 1, {
      title: 'Updated title',
      description: 'Added description',
    });
    expect(updated.title).toBe('Updated title');
    expect(updated.description).toBe('Added description');

    const removed = service.removeForUser(task.id, 1);
    expect(removed.id).toBe(task.id);
    expect(service.findForUser(1)).toHaveLength(0);
  });

  it('should return all tasks across all users in findAll', () => {
    service.create(1, { title: 'Task A' });
    service.create(2, { title: 'Task B' });

    const all = service.findAll();
    expect(all).toHaveLength(2);
  });
});
