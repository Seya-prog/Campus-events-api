export interface Event {
  id: string;
  title: string;
  description: string;
  location: string;
  eventDate: string; // ISO 8601 date string
  category: string;
  isPublished: boolean;
  /** ID of the organizer who owns this event (undefined = system/admin-created) */
  organizerId?: number;
  /** Stored poster filename inside ./uploads (never trust originalname) */
  posterFile?: string;
}
