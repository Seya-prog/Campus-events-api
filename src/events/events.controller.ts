import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Public } from '../auth/decorators/public.decorator.js';
import { CheckEventPolicy } from '../common/decorators/check-event-policy.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { EventOwnershipGuard } from '../common/guards/event-ownership.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { TimingInterceptor } from '../common/interceptors/timing.interceptor.js';
import type { AuthUser } from '../users/users.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import type { PaginatedEventsResponse } from './dto/paginated-events.dto.js';
import { PublishEventDto } from './dto/publish-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import type { Event } from './entities/event.entity.js';
import type { Session } from './entities/session.entity.js';
import { EventsService } from './events.service.js';

@ApiTags('Events')
@UseInterceptors(TimingInterceptor)
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // ─────────────────────────── Public read routes ───────────────────────────

  /**
   * GET /api/events
   * Returns paginated list of events with optional filtering and sorting.
   * Public route accessible without authentication.
   */
  @Public()
  @Get()
  @ApiOperation({
    summary: 'Find all events',
    description: 'Returns a paginated list of events with filtering, sorting, and search options.',
  })
  @ApiResponse({ status: 200, description: 'Paginated list of events with X-Total-Count header' })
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
  @ApiOperation({
    summary: 'Find upcoming events',
    description: 'Returns all events scheduled for today or in the future.',
  })
  @ApiResponse({ status: 200, description: 'Array of upcoming events' })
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
  @ApiOperation({
    summary: 'Find published events',
    description: 'Returns all published events.',
  })
  @ApiResponse({ status: 200, description: 'Array of published events' })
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
  @ApiOperation({
    summary: 'ParseIntPipe demonstration',
    description: 'Validates that query parameter "page" is a numeric integer.',
  })
  @ApiResponse({ status: 200, description: 'Parsed page number' })
  @ApiResponse({ status: 400, description: 'Validation failed (non-numeric string)' })
  findPageExample(@Query('page', ParseIntPipe) page: number) {
    return {
      page,
      message: 'Page received successfully',
    };
  }

  /**
   * GET /api/events/:id
   * Returns one event by ID or 404 if missing.
   * Public route.
   */
  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Find event by ID',
    description: 'Returns a single event matching the given event ID.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event unique identifier' })
  @ApiResponse({ status: 200, description: 'Event found' })
  @ApiResponse({ status: 404, description: 'Event not found' })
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
  @ApiOperation({
    summary: 'Find all sessions for an event',
    description: 'Returns session schedules belonging to the given event ID.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiResponse({ status: 200, description: 'Array of sessions' })
  @ApiResponse({ status: 404, description: 'Event not found' })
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
  @ApiOperation({
    summary: 'Find specific session under an event',
    description: 'Verifies relational integrity between event and session.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiParam({ name: 'sessionId', example: 'ses-201', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'Session details' })
  @ApiResponse({ status: 404, description: 'Event or session not found / session does not belong to event' })
  findSession(
    @Param('id') id: string,
    @Param('sessionId') sessionId: string,
  ): Session {
    return this.eventsService.findSession(id, sessionId);
  }

  // ────────────────────────── Protected write routes ────────────────────────

  /**
   * POST /api/events
   * Role-level guard: admin or organizer.
   * Records the caller's id as organizerId so they own the event.
   */
  @ApiBearerAuth()
  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'organizer')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new event',
    description:
      'Protected endpoint requiring Bearer authentication and organizer or admin role. ' +
      'The creator is recorded as the event owner (organizerId).',
  })
  @ApiResponse({ status: 201, description: 'Event created successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  @ApiResponse({ status: 403, description: 'Forbidden (insufficient role)' })
  create(@Body() body: CreateEventDto, @Req() req: Request): Event {
    const user = req.user as AuthUser;
    return this.eventsService.create(body, user.id);
  }

  /**
   * PATCH /api/events/:id
   * Resource-level ownership guard: admin OR the organizer who owns the event.
   * Mutable fields only (title, description, location, eventDate, category).
   * isPublished is intentionally excluded — use the /publish endpoint.
   */
  @ApiBearerAuth()
  @Patch(':id')
  @UseGuards(RolesGuard, EventOwnershipGuard)
  @Roles('admin', 'organizer')
  @CheckEventPolicy('update')
  @ApiOperation({
    summary: 'Update an event',
    description:
      'Admin may update any event. Organizer may only update events they own. ' +
      'isPublished cannot be changed here — use PATCH /events/:id/publish.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID to update' })
  @ApiResponse({ status: 200, description: 'Event updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (not the owner or insufficient role)' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  update(
    @Param('id') id: string,
    @Body() body: UpdateEventDto,
  ): Event {
    return this.eventsService.update(id, body);
  }

  /**
   * PATCH /api/events/:id/publish
   * Admin-only: set isPublished = true | false.
   * Organizers cannot publish; they must request promotion from an admin.
   */
  @ApiBearerAuth()
  @Patch(':id/publish')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Publish or unpublish an event (admin only)',
    description:
      'Admin-only endpoint to toggle the publication status of an event. ' +
      'Send { "isPublished": true } to publish or false to unpublish.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiResponse({ status: 200, description: 'Publication status updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (requires admin role)' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  setPublished(
    @Param('id') id: string,
    @Body() body: PublishEventDto,
  ): Event {
    return this.eventsService.setPublished(id, body);
  }

  /**
   * DELETE /api/events/:id
   * Resource-level ownership guard: admin OR the organizer who owns the event.
   */
  @ApiBearerAuth()
  @Delete(':id')
  @UseGuards(RolesGuard, EventOwnershipGuard)
  @Roles('admin', 'organizer')
  @CheckEventPolicy('delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an event by ID',
    description:
      'Admin may delete any event. Organizer may only delete events they own.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID to delete' })
  @ApiResponse({ status: 204, description: 'Event deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (not the owner or insufficient role)' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  remove(@Param('id') id: string): void {
    this.eventsService.remove(id);
  }
}
