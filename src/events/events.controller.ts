import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import type { PaginatedEventsResponse } from './dto/paginated-events.dto.js';
import type { Event } from './entities/event.entity.js';
import type { Session } from './entities/session.entity.js';
import { EventsService } from './events.service.js';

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
   * Demonstrates @Body() decorator.
   * Creates a new event with validated required fields.
   * Returns 201 Created on success, 400 Bad Request on invalid payload.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: CreateEventDto): Event {
    return this.eventsService.create(body);
  }
}
