import {
  BadRequestException,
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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { diskStorage } from 'multer';
import { mkdirSync } from 'node:fs';
import { extname } from 'node:path';
import { Public } from '../auth/decorators/public.decorator.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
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
import { UpdateSessionDto } from './dto/update-session.dto.js';
import type { Event } from './entities/event.entity.js';
import type { Session } from './entities/session.entity.js';
import { EventsService } from './events.service.js';

const POSTER_UPLOAD_DIR = './uploads';
const POSTER_MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_POSTER_MIMES = new Set(['image/jpeg', 'image/png']);

@ApiTags('Events')
@UseInterceptors(TimingInterceptor)
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // ─────────────────────────── Public read routes ───────────────────────────

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Find all events',
    description:
      'Returns a paginated list of events with filtering, sorting, and search options.',
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of events with X-Total-Count header',
  })
  findAll(
    @Query() query: FindEventsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): PaginatedEventsResponse {
    const result = this.eventsService.findAll(query);
    res.setHeader('X-Total-Count', result.total.toString());
    return result;
  }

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

  @Public()
  @Get('example')
  @ApiOperation({
    summary: 'ParseIntPipe demonstration',
    description: 'Validates that query parameter "page" is a numeric integer.',
  })
  @ApiResponse({ status: 200, description: 'Parsed page number' })
  @ApiResponse({
    status: 400,
    description: 'Validation failed (non-numeric string)',
  })
  findPageExample(@Query('page', ParseIntPipe) page: number) {
    return {
      page,
      message: 'Page received successfully',
    };
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id/poster')
  @ApiOperation({
    summary: 'Download event poster image',
    description:
      'Serves the uploaded event poster if the caller may view the event (published, or admin/owner).',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiResponse({ status: 200, description: 'Poster image file' })
  @ApiResponse({ status: 404, description: 'Event or poster not found' })
  getPoster(
    @Param('id') id: string,
    @Res() res: Response,
    @Req() req?: Request,
  ): void {
    const user = (req?.user as AuthUser | undefined) ?? null;
    const posterPath = this.eventsService.getPosterPath(id, user);
    res.sendFile(posterPath);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  @ApiOperation({
    summary: 'Find event by ID',
    description:
      'Returns a single event if published, or if the signed-in caller is admin or the owning organizer.',
  })
  @ApiParam({
    name: 'id',
    example: 'evt-101',
    description: 'Event unique identifier',
  })
  @ApiResponse({ status: 200, description: 'Event found' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  findOne(@Param('id') id: string, @Req() req?: Request): Event {
    if (req) {
      const user = (req.user as AuthUser | undefined) ?? null;
      return this.eventsService.findOneForViewer(id, user);
    }
    return this.eventsService.findOne(id);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id/sessions')
  @ApiOperation({
    summary: 'Find all sessions for an event',
    description: 'Returns session schedules belonging to the given event ID.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiResponse({ status: 200, description: 'Array of sessions' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  findSessions(@Param('id') id: string, @Req() req?: Request): Session[] {
    if (req) {
      const user = (req.user as AuthUser | undefined) ?? null;
      return this.eventsService.findSessionsByEventId(id, user);
    }
    return this.eventsService.findSessionsByEventId(id);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id/sessions/:sessionId')
  @ApiOperation({
    summary: 'Find specific session under an event',
    description: 'Verifies relational integrity between event and session.',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiParam({
    name: 'sessionId',
    example: 'ses-201',
    description: 'Session ID',
  })
  @ApiResponse({ status: 200, description: 'Session details' })
  @ApiResponse({
    status: 404,
    description:
      'Event or session not found / session does not belong to event',
  })
  findSession(
    @Param('id') id: string,
    @Param('sessionId') sessionId: string,
    @Req() req?: Request,
  ): Session {
    if (req) {
      const user = (req.user as AuthUser | undefined) ?? null;
      return this.eventsService.findSession(id, sessionId, user);
    }
    return this.eventsService.findSession(id, sessionId);
  }

  // ────────────────────────── Protected write routes ────────────────────────

  @ApiBearerAuth()
  @Post()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'ORGANIZER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new event',
    description:
      'Protected endpoint requiring Bearer authentication and organizer or admin role. ' +
      'The creator is recorded as the event owner (organizerId).',
  })
  @ApiResponse({ status: 201, description: 'Event created successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid Bearer token',
  })
  @ApiResponse({ status: 403, description: 'Forbidden (insufficient role)' })
  create(@Body() body: CreateEventDto, @Req() req: Request): Event {
    const user = req.user as AuthUser;
    return this.eventsService.create(body, user.id);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @UseGuards(RolesGuard, EventOwnershipGuard)
  @Roles('ADMIN', 'ORGANIZER')
  @CheckEventPolicy('update')
  @ApiOperation({
    summary: 'Update an event',
    description:
      'Admin may update any event. Organizer may only update events they own (others receive 404). ' +
      'isPublished cannot be changed here — use PATCH /events/:id/publish.',
  })
  @ApiParam({
    name: 'id',
    example: 'evt-101',
    description: 'Event ID to update',
  })
  @ApiResponse({ status: 200, description: 'Event updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (insufficient role)' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  update(
    @Param('id') id: string,
    @Body() body: UpdateEventDto,
    @Req() req?: Request,
  ): Event {
    const user = req?.user as AuthUser | undefined;
    return user
      ? this.eventsService.update(id, body, user)
      : this.eventsService.update(id, body);
  }

  @ApiBearerAuth()
  @Patch(':id/sessions/:sessionId')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'ORGANIZER')
  @ApiOperation({
    summary: 'Update a session under an event',
    description:
      'Admin may update any session. Organizer may only update sessions under events they own (others receive 404).',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Parent Event ID' })
  @ApiParam({
    name: 'sessionId',
    example: 'ses-201',
    description: 'Session ID to update',
  })
  @ApiResponse({ status: 200, description: 'Session updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (insufficient role)' })
  @ApiResponse({ status: 404, description: 'Event or session not found' })
  updateSession(
    @Param('id') id: string,
    @Param('sessionId') sessionId: string,
    @Body() body: UpdateSessionDto,
    @Req() req?: Request,
  ): Session {
    const user = req?.user as AuthUser | undefined;
    return user
      ? this.eventsService.updateSession(id, sessionId, body, user)
      : this.eventsService.updateSession(id, sessionId, body);
  }

  @ApiBearerAuth()
  @Post(':id/poster')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'ORGANIZER')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(POSTER_UPLOAD_DIR, { recursive: true });
          cb(null, POSTER_UPLOAD_DIR);
        },
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname).toLowerCase();
          const generated = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
          cb(null, generated);
        },
      }),
      limits: {
        fileSize: POSTER_MAX_BYTES,
      },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_POSTER_MIMES.has(file.mimetype)) {
          cb(
            new BadRequestException(
              'Invalid file type. Allowed: image/jpeg, image/png',
            ),
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload an event poster (JPEG or PNG up to 5 MB)',
  })
  @ApiParam({ name: 'id', example: 'evt-101', description: 'Event ID' })
  @ApiResponse({ status: 201, description: 'Poster uploaded' })
  @ApiResponse({ status: 400, description: 'Invalid file type or missing file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (insufficient role)' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  @ApiResponse({ status: 413, description: 'File exceeds 5 MB limit' })
  uploadPoster(
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
    @Req() req?: Request,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    const user = req?.user as AuthUser | undefined;
    return this.eventsService.setPoster(id, file.filename, user);
  }

  @ApiBearerAuth()
  @Patch(':id/publish')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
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

  @ApiBearerAuth()
  @Delete(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @UseGuards(RolesGuard, EventOwnershipGuard)
  @Roles('ADMIN', 'ORGANIZER')
  @CheckEventPolicy('delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an event by ID',
    description:
      'Admin may delete any event. Organizer may only delete events they own (others receive 404).',
  })
  @ApiParam({
    name: 'id',
    example: 'evt-106',
    description: 'Event ID to delete',
  })
  @ApiResponse({ status: 204, description: 'Event deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden (insufficient role)' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  remove(@Param('id') id: string, @Req() req?: Request): void {
    const user = req?.user as AuthUser | undefined;
    if (user) {
      this.eventsService.remove(id, user);
    } else {
      this.eventsService.remove(id);
    }
  }
}
