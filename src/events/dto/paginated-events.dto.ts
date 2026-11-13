import { Event } from '../entities/event.entity.js';

export interface PaginatedEventsResponse {
  items: Event[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

