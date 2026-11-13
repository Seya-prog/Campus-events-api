export interface Session {
  id: string;
  eventId: string;
  title: string;
  startsAt: string; // ISO 8601 date string
  endsAt: string; // ISO 8601 date string
  room: string;
}

