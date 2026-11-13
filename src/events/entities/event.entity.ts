export interface Event {
  id: string;
  title: string;
  description: string;
  location: string;
  eventDate: string; // ISO 8601 date string
  category: string;
  isPublished: boolean;
}

