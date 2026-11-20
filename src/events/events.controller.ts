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
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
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
   * Public route accessible without authentication.
   */
  @Public()
  @Get()
  findAll(
    @Query() query: FindEventsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): PaginatedEventsResponse {
    const result = this.eventsService.findAll(query);
    res.setHeader('X-Total-Count', result.total.toString());
    return result;
  }

  /**
   * Routing Rule: Static routes must be declared before dynamic :id routes!
   * GET /api/events/upcoming
   * Returns events whose date is today or later.
   * Public route.
   */
  @Public()
  @Get('upcoming')
  findUpcoming(): Event[] {
    return this.eventsService.findUpcoming();
  }

  /**
   * Routing Rule: Static route declared before :id route!
   * GET /api/events/published
   * Public route.
   */
  @Public()
  @Get('published')
  findPublished(): Event[] {
    return this.eventsService.findPublished();
  }

  /**
   * Routing Rule: Static route declared before :id route!
   * GET /api/events/example?page=2
   * Demonstrates ParseIntPipe parameter validation and transformation.
   * Public route.
   */
  @Public()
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
   * Public route.
   */
  @Public()
  @Get(':id')
  findOne(@Param('id') id: string): Event {
    return this.eventsService.findOne(id);
  }

  /**
   * GET /api/events/:id/sessions
   * Returns all sessions belonging to the specified event.
   * Public route.
   */
  @Public()
  @Get(':id/sessions')
  findSessions(@Param('id') id: string): Session[] {
    return this.eventsService.findSessionsByEventId(id);
  }

  /**
   * GET /api/events/:id/sessions/:sessionId
   * Returns a specific session belonging to the specified event.
   * Public route.
   */
  @Public()
  @Get(':id/sessions/:sessionId')
  findSession(
    @Param('id') id: string,
    @Param('sessionId') sessionId: string,
  ): Session {
    return this.eventsService.findSession(id, sessionId);
  }

  /**
   * POST /api/events
   * Protected route: requires JWT Bearer authentication (via global JwtAuthGuard)
   * and role check via RolesGuard ('admin' or 'organizer').
   */
  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'organizer')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: CreateEventDto): Event {
    return this.eventsService.create(body);
  }

  /**
   * DELETE /api/events/:id
   * Protected route: requires JWT Bearer authentication (via global JwtAuthGuard)
   * and role check via RolesGuard ('admin').
   */
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.eventsService.remove(id);
  }
}
