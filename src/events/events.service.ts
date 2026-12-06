import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { EventPolicy, type PolicyUser } from '../common/policies/event.policy.js';
import { MailService } from '../mail/mail.service.js';
import { UsersService } from '../users/users.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import { PaginatedEventsResponse } from './dto/paginated-events.dto.js';
import { PublishEventDto } from './dto/publish-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import { Event } from './entities/event.entity.js';
import { Session } from './entities/session.entity.js';

/**
 * organizerId mapping for seeded events:
 *   organizer1@campus.et  = user id 6  → owns evt-101, evt-102
 *   organizer2@campus.et  = user id 7  → owns evt-103
 *   (evt-104..106 are admin-created: organizerId undefined)
 */
@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);
  private readonly fallbackPolicy = new EventPolicy();

  constructor(
    @Optional() private readonly eventPolicy?: EventPolicy,
    @Optional() private readonly usersService?: UsersService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  private get policy(): EventPolicy {
    return this.eventPolicy ?? this.fallbackPolicy;
  }

  private deletePosterFile(filename: string | undefined): void {
    if (!filename) return;
    const fullPath = resolve(process.cwd(), 'uploads', filename);
    if (existsSync(fullPath)) {
      rmSync(fullPath, { force: true });
    }
  }

  private async notifyOrganizerOnAdminUpdate(
    organizerId: number,
    eventTitle: string,
  ): Promise<void> {
    if (!this.usersService || !this.mailService) return;
    try {
      const organizer = await this.usersService.findById(organizerId);
      if (organizer?.email) {
        await this.mailService.sendEventUpdated(organizer.email, eventTitle);
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Failed to notify organizer ${organizerId} for event update: ${detail}`,
      );
    }
  }

  private events: Event[] = [
    {
      id: 'evt-101',
      title: 'Intro to Cloud Computing',
      description:
        'A beginner-friendly campus workshop on cloud computing concepts, containers, and deployment.',
      location: 'Engineering Block, Room 2',
      eventDate: '2026-12-04T09:00:00.000Z',
      category: 'technology',
      isPublished: true,
      organizerId: 6, // organizer1@campus.et
    },
    {
      id: 'evt-102',
      title: 'Campus Career Fair 2026',
      description:
        'Meet top employers and explore internship opportunities with leading tech, finance, and engineering firms.',
      location: 'Main Hall',
      eventDate: '2026-11-20T10:00:00.000Z',
      category: 'career',
      isPublished: true,
      organizerId: 6, // organizer1@campus.et
    },
    {
      id: 'evt-103',
      title: 'AI & Machine Learning Symposium',
      description:
        'Keynotes and technical deep dives into modern generative models and agentic workflows.',
      location: 'Science Center, Hall B',
      eventDate: '2026-12-15T14:00:00.000Z',
      category: 'technology',
      isPublished: true,
      organizerId: 7, // organizer2@campus.et
    },
    {
      id: 'evt-104',
      title: 'Annual Hackathon Orientation',
      description:
        'Rules, team formation, and mentor introductions for the 48-hour campus hackathon.',
      location: 'Student Union',
      eventDate: '2026-10-10T11:00:00.000Z',
      category: 'technology',
      isPublished: true,
      // organizerId undefined → admin-created, only admin can update/delete
    },
    {
      id: 'evt-105',
      title: 'Spring Music & Arts Gala',
      description:
        'A showcase of student talent across acoustic performances, orchestra, and visual arts.',
      location: 'Auditorium B',
      eventDate: '2027-03-25T18:00:00.000Z',
      category: 'arts',
      isPublished: false,
      // organizerId undefined → admin-created
    },
    {
      id: 'evt-106',
      title: 'Intramural Basketball Championship',
      description:
        'The final match of the semester tournament between department champions.',
      location: 'Campus Sports Arena',
      eventDate: '2026-11-18T16:00:00.000Z',
      category: 'sports',
      isPublished: true,
      // organizerId undefined → admin-created
    },
  ];

  private sessions: Session[] = [
    {
      id: 'ses-201',
      eventId: 'evt-101',
      title: 'Keynote: What is Cloud Native?',
      startsAt: '2026-12-04T09:00:00.000Z',
      endsAt: '2026-12-04T10:15:00.000Z',
      room: 'Room 201',
    },
    {
      id: 'ses-202',
      eventId: 'evt-101',
      title: 'Hands-on Kubernetes Workshop',
      startsAt: '2026-12-04T10:30:00.000Z',
      endsAt: '2026-12-04T12:00:00.000Z',
      room: 'Lab 3',
    },
    {
      id: 'ses-203',
      eventId: 'evt-102',
      title: 'Resume Review & Speed Interviews',
      startsAt: '2026-11-20T10:00:00.000Z',
      endsAt: '2026-11-20T12:00:00.000Z',
      room: 'Main Hall Booths',
    },
    {
      id: 'ses-204',
      eventId: 'evt-102',
      title: 'Tech Industry Panel: Breaking into the Workforce',
      startsAt: '2026-11-20T13:00:00.000Z',
      endsAt: '2026-11-20T14:30:00.000Z',
      room: 'Auditorium A',
    },
    {
      id: 'ses-205',
      eventId: 'evt-103',
      title: 'Neural Networks from Scratch',
      startsAt: '2026-12-15T14:00:00.000Z',
      endsAt: '2026-12-15T15:30:00.000Z',
      room: 'Hall B',
    },
  ];

  /**
   * Find events with filtering, sorting, and pagination
   */
  findAll(query?: FindEventsQueryDto): PaginatedEventsResponse {
    // 1. Filter
    let filtered = [...this.events];

    if (query?.category) {
      const categoryQuery = query.category.trim().toLowerCase();
      filtered = filtered.filter(
        (e) => e.category.toLowerCase() === categoryQuery,
      );
    }

    if (query?.location) {
      const locationQuery = query.location.trim().toLowerCase();
      filtered = filtered.filter((e) =>
        e.location.toLowerCase().includes(locationQuery),
      );
    }

    if (query?.isPublished !== undefined && query?.isPublished !== null) {
      const isPub =
        typeof query.isPublished === 'boolean'
          ? query.isPublished
          : String(query.isPublished).toLowerCase() === 'true';
      filtered = filtered.filter((e) => e.isPublished === isPub);
    }

    if (query?.search) {
      const searchQuery = query.search.trim().toLowerCase();
      filtered = filtered.filter((e) =>
        e.title.toLowerCase().includes(searchQuery),
      );
    }

    if (query?.dateFrom) {
      const fromDate = new Date(query.dateFrom);
      filtered = filtered.filter((e) => new Date(e.eventDate) >= fromDate);
    }

    if (query?.dateTo) {
      const toDate = new Date(query.dateTo);
      filtered = filtered.filter((e) => new Date(e.eventDate) <= toDate);
    }

    // 2. Sort (Sort a copy to preserve seed data order)
    const sorted = [...filtered];

    if (query?.sortBy) {
      const sortBy = String(query.sortBy);
      if (sortBy !== 'eventDate' && sortBy !== 'title') {
        throw new BadRequestException(
          `Invalid sortBy parameter: '${sortBy}'. Allowed fields are: 'eventDate', 'title'`,
        );
      }

      const order = (query.order ?? 'asc').toLowerCase();
      if (order !== 'asc' && order !== 'desc') {
        throw new BadRequestException(
          `Invalid order parameter: '${order}'. Allowed values are: 'asc', 'desc'`,
        );
      }

      sorted.sort((a, b) => {
        let comparison = 0;
        if (sortBy === 'title') {
          comparison = a.title.localeCompare(b.title);
        } else if (sortBy === 'eventDate') {
          comparison =
            new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
        }
        return order === 'desc' ? -comparison : comparison;
      });
    }

    // 3. Paginate
    const page = query?.page && query.page > 0 ? Number(query.page) : 1;
    const limit = query?.limit && query.limit > 0 ? Number(query.limit) : 5;
    const total = sorted.length;
    const offset = (page - 1) * limit;
    const start = offset;
    const end = start + limit;
    const items = sorted.slice(start, end);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Return events whose date is today or later
   */
  findUpcoming(): Event[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.events
      .filter((e) => new Date(e.eventDate) >= today)
      .sort(
        (a, b) =>
          new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
      );
  }

  /**
   * Return only published events (Stretch challenge)
   */
  findPublished(): Event[] {
    return this.events.filter((e) => e.isPublished);
  }

  /**
   * Return one event by ID
   */
  findOne(id: string): Event {
    const event = this.events.find((e) => e.id === id);
    if (!event) {
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }
    return event;
  }

  /**
   * Return one event by ID if visible to the viewer (published, or admin/owner).
   */
  findOneForViewer(id: string, user?: PolicyUser | null): Event {
    const event = this.findOne(id);
    if (!this.policy.canView(user, event)) {
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }
    return event;
  }

  /**
   * Return sessions belonging to an event
   */
  findSessionsByEventId(eventId: string, user?: PolicyUser | null): Session[] {
    const event = this.findOne(eventId);
    if (user !== undefined && !this.policy.canView(user, event)) {
      throw new NotFoundException(`Event with ID '${eventId}' not found`);
    }
    return this.sessions.filter((s) => s.eventId === eventId);
  }

  /**
   * Return one session belonging to a specific event
   */
  findSession(
    eventId: string,
    sessionId: string,
    user?: PolicyUser | null,
  ): Session {
    const event = this.findOne(eventId);
    if (user !== undefined && !this.policy.canView(user, event)) {
      throw new NotFoundException(`Event with ID '${eventId}' not found`);
    }
    const session = this.sessions.find(
      (s) => s.id === sessionId && s.eventId === eventId,
    );
    if (!session) {
      throw new NotFoundException(
        `Session with ID '${sessionId}' not found for event '${eventId}'`,
      );
    }
    return session;
  }

  /**
   * Create a new event, recording the creator's id as organizerId
   */
  create(dto: CreateEventDto, organizerId?: number): Event {
    if (
      !dto.title ||
      !dto.description ||
      !dto.location ||
      !dto.eventDate ||
      !dto.category
    ) {
      throw new BadRequestException(
        'Missing required fields for event creation',
      );
    }

    if (isNaN(new Date(dto.eventDate).getTime())) {
      throw new BadRequestException('eventDate must be a valid ISO date');
    }

    const id = dto.id ?? `evt-${Date.now()}`;
    const newEvent: Event = {
      id,
      title: dto.title,
      description: dto.description,
      location: dto.location,
      eventDate: new Date(dto.eventDate).toISOString(),
      category: dto.category,
      isPublished: dto.isPublished ?? false,
      organizerId,
    };

    this.events.push(newEvent);
    return newEvent;
  }

  /**
   * Partially update an event's mutable fields. Enforces EventPolicy.canManage
   * when `user` is provided, and notifies the organizer when an admin edits.
   */
  update(id: string, dto: UpdateEventDto, user?: PolicyUser): Event {
    const event = this.findOne(id);

    if (user !== undefined && !this.policy.canManage(user, event)) {
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }

    if (dto.title !== undefined) event.title = dto.title;
    if (dto.description !== undefined) event.description = dto.description;
    if (dto.location !== undefined) event.location = dto.location;
    if (dto.category !== undefined) event.category = dto.category;
    if (dto.eventDate !== undefined) {
      if (isNaN(new Date(dto.eventDate).getTime())) {
        throw new BadRequestException('eventDate must be a valid ISO date');
      }
      event.eventDate = new Date(dto.eventDate).toISOString();
    }

    if (
      user !== undefined &&
      event.organizerId !== undefined &&
      user.id !== event.organizerId
    ) {
      void this.notifyOrganizerOnAdminUpdate(event.organizerId, event.title);
    }

    return event;
  }

  /**
   * Partially update a session under its parent event.
   * Enforces parent event existence, session-to-event link, and EventPolicy.canManage.
   */
  updateSession(
    eventId: string,
    sessionId: string,
    dto: UpdateSessionDto,
    user?: PolicyUser,
  ): Session {
    const event = this.findOne(eventId);
    const session = this.sessions.find(
      (s) => s.id === sessionId && s.eventId === event.id,
    );
    if (!session) {
      throw new NotFoundException(
        `Session with ID '${sessionId}' not found for event '${eventId}'`,
      );
    }

    if (user !== undefined && !this.policy.canManage(user, event)) {
      throw new NotFoundException(`Event with ID '${eventId}' not found`);
    }

    if (dto.title !== undefined) session.title = dto.title;
    if (dto.room !== undefined) session.room = dto.room;
    if (dto.startsAt !== undefined) {
      if (isNaN(new Date(dto.startsAt).getTime())) {
        throw new BadRequestException('startsAt must be a valid ISO date');
      }
      session.startsAt = new Date(dto.startsAt).toISOString();
    }
    if (dto.endsAt !== undefined) {
      if (isNaN(new Date(dto.endsAt).getTime())) {
        throw new BadRequestException('endsAt must be a valid ISO date');
      }
      session.endsAt = new Date(dto.endsAt).toISOString();
    }

    return session;
  }

  /**
   * Attach or replace an event's poster filename after checking ownership.
   */
  setPoster(
    id: string,
    posterFilename: string,
    user?: PolicyUser,
  ): { eventId: string; posterFile: string } {
    const event = this.events.find((e) => e.id === id);
    if (!event || (user !== undefined && !this.policy.canManage(user, event))) {
      this.deletePosterFile(posterFilename);
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }

    if (event.posterFile && event.posterFile !== posterFilename) {
      this.deletePosterFile(event.posterFile);
    }
    event.posterFile = posterFilename;

    return { eventId: event.id, posterFile: posterFilename };
  }

  /**
   * Resolve an event's poster file path if visible to the caller.
   */
  getPosterPath(id: string, user?: PolicyUser | null): string {
    const event = this.findOneForViewer(id, user);
    if (!event.posterFile) {
      throw new NotFoundException(`Poster not found for event '${id}'`);
    }
    const fullPath = resolve(process.cwd(), 'uploads', event.posterFile);
    if (!existsSync(fullPath)) {
      throw new NotFoundException(`Poster not found for event '${id}'`);
    }
    return fullPath;
  }

  /**
   * Publish or unpublish an event (admin-only action).
   */
  setPublished(id: string, dto: PublishEventDto): Event {
    const event = this.findOne(id);
    event.isPublished = dto.isPublished;
    return event;
  }

  /**
   * Delete an event by ID, enforcing EventPolicy.canManage when `user` is provided.
   */
  remove(id: string, user?: PolicyUser): void {
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }

    const event = this.events[index];
    if (user !== undefined && !this.policy.canManage(user, event)) {
      throw new NotFoundException(`Event with ID '${id}' not found`);
    }

    this.deletePosterFile(event.posterFile);
    this.events.splice(index, 1);
  }
}
