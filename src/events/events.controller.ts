import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiKeyGuard } from '../common/guards/api-key.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { TimingInterceptor } from '../common/interceptors/timing.interceptor.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import type { PaginatedEventsResponse } from './dto/paginated-events.dto.js';
import type { Event } from './entities/event.entity.js';
import type { Session } from './entities/session.entity.js';
import { EventsService } from './events.service.js';

@UseInterceptors(TimingInterceptor)
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  /**
   * GET /api/events
   * Returns paginated list of events with optional filtering and sorting.
   * Demonstrates @Query() decorator and sets X-Total-Count header.
   */
  @Get()
  findAll(
    @Query() query: FindEventsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): PaginatedEventsResponse {
    const result = this.eventsService.findAll(query);
    // Stretch challenge: Set X-Total-Count header with matching count
    res.setHeader('X-Total-Count', result.total.toString());
    return result;
  }

  /**
   * Routing Rule: Static routes must be declared before dynamic :id routes!
   * GET /api/events/upcoming
   * Returns events whose date is today or later.
   */
  @Get('upcoming')
  findUpcoming(): Event[] {
    return this.eventsService.findUpcoming();
  }

  /**
   * Routing Rule: Static route declared before :id route!
   * GET /api/events/published
   * Stretch challenge: Returns only published events.
   */
  @Get('published')
  findPublished(): Event[] {
    return this.eventsService.findPublished();
  }

  /**
   * Routing Rule: Static route declared before :id route!
   * GET /api/events/example?page=2
   * Demonstrates ParseIntPipe parameter validation and transformation.
   */
  @Get('example')
  findPageExample(@Query('page', ParseIntPipe) page: number) {
    return {
      page,
      message: 'Page received successfully',
    };
  }

  /**
   * GET /api/events/:id
   * Demonstrates @Param('id') decorator.
   * Returns one event by ID or 404 if missing.
   */
  @Get(':id')
  findOne(@Param('id') id: string): Event {
    return this.eventsService.findOne(id);
  }

  /**
   * GET /api/events/:id/sessions
   * Returns all sessions belonging to the specified event.
   */
  @Get(':id/sessions')
  findSessions(@Param('id') id: string): Session[] {
    return this.eventsService.findSessionsByEventId(id);
  }

  /**
   * GET /api/events/:id/sessions/:sessionId
   * Returns a specific session belonging to the specified event.
   * Returns 404 if event is missing or if session does not belong to the event.
   */
  @Get(':id/sessions/:sessionId')
  findSession(
    @Param('id') id: string,
    @Param('sessionId') sessionId: string,
  ): Session {
    return this.eventsService.findSession(id, sessionId);
  }

  /**
   * POST /api/events
   * Demonstrates @Body(), @UseGuards(ApiKeyGuard, RolesGuard), and @Roles('admin', 'organizer').
   * Creates a new event with validated required fields.
   * Requires headers:
   *   - x-api-key: campus-admin-key
   *   - x-user-role: admin (or organizer)
   * Returns:
   *   - 201 Created on success
   *   - 401 Unauthorized if API key is missing/invalid
   *   - 403 Forbidden if user lacks required role
   *   - 400 Bad Request on invalid payload
   */
  @Post()
  @UseGuards(ApiKeyGuard, RolesGuard)
  @Roles('admin', 'organizer')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: CreateEventDto): Event {
    return this.eventsService.create(body);
  }

  /**
   * DELETE /api/events/:id
   * Demonstrates @UseGuards(RolesGuard) and @Roles('admin').
   * Deletes an event by ID.
   * Requires header:
   *   - x-user-role: admin
   * Returns:
   *   - 204 No Content on success
   *   - 403 Forbidden if user is not an admin
   *   - 404 Not Found if event does not exist
   */
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.eventsService.remove(id);
  }
}
