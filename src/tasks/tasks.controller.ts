import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { Task } from './entities/task.entity.js';
import { TasksService } from './tasks.service.js';

type RequestUser = {
  id?: number;
  userId?: number;
  email: string;
  roles?: string[];
  role?: string;
};

type AuthenticatedRequest = Request & { user: RequestUser };

function extractUserId(user: RequestUser): number {
  return user.userId ?? user.id!;
}

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a task owned by the caller' })
  @ApiResponse({ status: 201, description: 'Task created', type: Task })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateTaskDto): Task {
    return this.tasksService.create(extractUserId(req.user), dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List tasks owned by the caller' })
  @ApiResponse({ status: 200, description: 'Caller tasks', type: [Task] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findMine(@Req() req: AuthenticatedRequest): Task[] {
    return this.tasksService.findForUser(extractUserId(req.user));
  }

  @Get('all')
  @Roles('staff')
  @ApiOperation({ summary: 'List all tasks (staff only)' })
  @ApiResponse({ status: 200, description: 'All tasks', type: [Task] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  findAll(): Task[] {
    return this.tasksService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single task owned by the caller' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task details', type: Task })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id') id: string, @Req() req: AuthenticatedRequest): Task {
    return this.tasksService.findOneForUser(id, extractUserId(req.user));
  }

  @Patch(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update a task owned by the caller' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task updated', type: Task })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  update(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateTaskDto,
  ): Task {
    return this.tasksService.updateForUser(id, extractUserId(req.user), dto);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Delete a task owned by the caller' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task deleted', type: Task })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest): Task {
    return this.tasksService.removeForUser(id, extractUserId(req.user));
  }
}
