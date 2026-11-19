import type {
  Event,
  Session,
  PaginatedEvents,
  EventQueryParams,
} from "@/types/event";

const API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000/api";
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || "campus-admin-key";
const USER_ROLE = process.env.NEXT_PUBLIC_USER_ROLE || "organizer";

export async function getEvents(
  params?: EventQueryParams
): Promise<PaginatedEvents> {
  const query = new URLSearchParams();

  if (params?.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (params?.location && params.location.trim()) {
    query.set("location", params.location.trim());
  }
  if (
    params?.isPublished !== undefined &&
    params.isPublished !== "" &&
    params.isPublished !== "all"
  ) {
    query.set("isPublished", String(params.isPublished));
  }
  if (params?.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params?.order) {
    query.set("order", params.order);
  }
  if (params?.page) {
    query.set("page", String(params.page));
  }
  if (params?.limit) {
    query.set("limit", String(params.limit));
  }

  const queryString = query.toString();
  const url = `${API_URL}/events${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    let errorMsg = "Failed to fetch events";
    try {
      const errData = await response.json();
      if (errData?.message) {
        errorMsg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message;
      }
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export async function getUpcomingEvents(): Promise<Event[]> {
  const response = await fetch(`${API_URL}/events/upcoming`, {
    cache: "no-store",
  });

  if (!response.ok) {
    let errorMsg = "Failed to fetch upcoming events";
    try {
      const errData = await response.json();
      if (errData?.message) errorMsg = errData.message;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export async function getEventById(id: string): Promise<Event> {
  const response = await fetch(`${API_URL}/events/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Event with ID "${id}" was not found.`);
    }
    throw new Error("Failed to fetch event details");
  }

  return response.json();
}

export async function getEventSessions(id: string): Promise<Session[]> {
  const response = await fetch(
    `${API_URL}/events/${encodeURIComponent(id)}/sessions`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Sessions not found for this event");
    }
    throw new Error("Failed to fetch sessions");
  }

  return response.json();
}

export async function getSessionById(
  eventId: string,
  sessionId: string
): Promise<Session> {
  const response = await fetch(
    `${API_URL}/events/${encodeURIComponent(eventId)}/sessions/${encodeURIComponent(sessionId)}`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Session "${sessionId}" not found under event "${eventId}".`);
    }
    throw new Error("Failed to fetch session details");
  }

  return response.json();
}

export async function createEvent(event: Omit<Event, "id">): Promise<Event> {
  const response = await fetch(`${API_URL}/events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
      "x-user-role": USER_ROLE,
    },
    body: JSON.stringify(event),
  });

  if (!response.ok) {
    let errorMsg = "Failed to create event";
    try {
      const errData = await response.json();
      if (errData?.message) {
        errorMsg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message;
      }
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return response.json();
}
