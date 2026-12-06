import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TasksController } from './tasks.controller.js';
import type { TasksService } from './tasks.service.js';

describe('TasksController', () => {
  let controller: TasksController;
  let mockService: Partial<TasksService>;

  beforeEach(() => {
    mockService = {
      create: vi.fn(),
      findForUser: vi.fn(),
      findAll: vi.fn(),
      findOneForUser: vi.fn(),
      updateForUser: vi.fn(),
      removeForUser: vi.fn(),
    };
    controller = new TasksController(mockService as TasksService);
  });

  it('should pass caller id from req.user to service methods', () => {
    const req = { user: { id: 7, email: 'user@example.com', roles: ['user'] } } as any;

    controller.create(req, { title: 'My task' });
    expect(mockService.create).toHaveBeenCalledWith(7, { title: 'My task' });

    controller.findMine(req);
    expect(mockService.findForUser).toHaveBeenCalledWith(7);

    controller.findOne('task-1', req);
    expect(mockService.findOneForUser).toHaveBeenCalledWith('task-1', 7);

    controller.update('task-1', req, { title: 'New' });
    expect(mockService.updateForUser).toHaveBeenCalledWith('task-1', 7, { title: 'New' });

    controller.remove('task-1', req);
    expect(mockService.removeForUser).toHaveBeenCalledWith('task-1', 7);

    controller.findAll();
    expect(mockService.findAll).toHaveBeenCalled();
  });
});
