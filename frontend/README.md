# 🎓 Campus Events Web Application — Frontend

A modern, responsive campus events discovery and management web platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and the native **JavaScript Fetch API**. The application connects to an existing **NestJS Campus Events REST API**.

---

## 📌 Project Overview

This frontend application allows students, faculty, and event organizers to:
1. **Discover Events**: Browse workshops, career fairs, hackathons, sports, and arts performances.
2. **Upcoming Events**: View upcoming campus events on the dashboard.
3. **Event Details**: Read full event descriptions, location, categories, publication status, and session agendas.
4. **Browse Sessions**: Explore multi-session schedules, allocated rooms, start/end times via dedicated modals and pages.
5. **Search & Filter**: Filter by category, location, and publication status, sort by date or title, and perform client-side title search.
6. **Create Events**: Submit new campus events via a validated form with success notifications and state updates.

---

## 🛠️ Technologies Used

- **Framework**: [Next.js](https://nextjs.org/) (App Router, Server & Client Components)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict typing with comprehensive interfaces)
- **UI & Styling**: [Tailwind CSS](https://tailwindcss.com/) (Responsive mobile, tablet & desktop layout)
- **HTTP Client**: Native **Fetch API** with `cache: "no-store"` (No Axios or third-party wrappers)
- **Icons**: Custom SVG vector icon library (Zero external bundle bloat)
- **Backend API**: Existing NestJS Campus Events API

---

## 📂 Project Structure

```text
frontend/
├── .env.local                       # Environment variables (API Base URL, Security Headers)
├── next.config.ts                   # Next.js configuration
├── package.json                     # Scripts and dependencies
├── tsconfig.json                    # TypeScript compiler configuration
└── src/
    ├── app/
    │   ├── layout.tsx               # Root layout (Navbar, Footer, Geist fonts)
    │   ├── page.tsx                 # Page 1: Home / Dashboard (Server Component)
    │   ├── not-found.tsx            # Styled 404 Not Found view
    │   ├── loading.tsx              # Route transition loading state
    │   ├── error.tsx                # Graceful runtime error boundary
    │   ├── create-event/
    │   │   └── page.tsx             # Alias for create-event
    │   └── events/
    │       ├── page.tsx             # Page 2: All Events (Filters, Sort, Pagination, Search)
    │       ├── create-event/
    │       │   └── page.tsx         # Page 5: Create Event Form (Client validation)
    │       └── [id]/
    │           ├── page.tsx         # Page 3: Event Details & Sessions list
    │           └── sessions/
    │               └── [sessionId]/
    │                   └── page.tsx # Page 4: Dedicated Session Details
    ├── components/
    │   ├── Navbar.tsx               # Responsive header with mobile toggle
    │   ├── Footer.tsx               # Campus brand and quick navigation
    │   ├── EventCard.tsx            # Reusable card with badges & formatted dates
    │   ├── SearchBar.tsx            # Client-side title search bar
    │   ├── EventFilters.tsx         # Category, location, status filters & sorters
    │   ├── Pagination.tsx           # Page navigation & item counters
    │   ├── SessionModal.tsx         # Modal dialog for instant session inspection
    │   ├── Loading.tsx              # Loading spinner component
    │   └── icons.tsx                # SVG icon set
    ├── services/
    │   └── eventService.ts          # Native Fetch API service integrating NestJS endpoints
    └── types/
        └── event.ts                 # Event, Session, PaginatedEvents interfaces
```

---

## ⚙️ Environment Variables

Create or edit `.env.local` in the `frontend` folder:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000/api
NEXT_PUBLIC_API_KEY=campus-admin-key
NEXT_PUBLIC_USER_ROLE=organizer
```

- `NEXT_PUBLIC_API_BASE_URL`: Base URL of the running NestJS API.
- `NEXT_PUBLIC_API_KEY`: API key required by `ApiKeyGuard` for creating events.
- `NEXT_PUBLIC_USER_ROLE`: User role required by `RolesGuard` (`admin` or `organizer`).

---

## 🚀 Installation & Running Instructions

### 1. Start the Backend API (NestJS)

Open a terminal in the root `Campus-events-api` directory:

```bash
cd Campus-events-api
npm install
npm run start
```
The API will start at: `http://localhost:3000/api`

### 2. Start the Frontend Application (Next.js)

Open a second terminal in the `frontend` directory:

```bash
cd Campus-events-api/frontend
npm install
npm run dev
```

Open your browser at:
👉 **`http://localhost:3001`** (or `http://localhost:3000` if port 3000 is free)

---

## 📡 API Endpoints Used

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/events` | Fetches paginated events with optional filters (`category`, `location`, `isPublished`, `sortBy`, `order`, `page`, `limit`) |
| `GET` | `/api/events/upcoming` | Fetches events scheduled for today or in the future |
| `GET` | `/api/events/:id` | Fetches single event details by its ID |
| `GET` | `/api/events/:id/sessions` | Fetches all session agendas for a specific event |
| `GET` | `/api/events/:id/sessions/:sessionId` | Fetches a specific session under an event |
| `POST` | `/api/events` | Creates a new event with JSON payload and auth headers |

---

## 🌟 Application Features & Pages

### 1. Page 1 — Home / Dashboard (`/`)
- Hero banner introducing campus activities with quick action buttons.
- Features summary cards (Skill Workshops, Career Fairs, Student Life).
- Upcoming events section powered by `getUpcomingEvents()`.
- Responsive event cards showing category tags, date, location, and status.

### 2. Page 2 — All Events (`/events`)
- Complete event catalog with server pagination (`page`, `limit`, `totalPages`, `total`).
- **Category Filter**: Filter events by Technology, Career, Arts, Sports.
- **Location Filter**: Filter by building or room name.
- **Publication Status**: Filter by Published or Draft.
- **Sorting Options**: Sort by `eventDate` or `title` in `asc` or `desc` order.
- **Frontend Title Search**: Real-time client-side search without inventing non-existent backend routes.
- **Empty & Error States**: Graceful messages when no events match or when backend is down.

### 3. Page 3 — Event Details (`/events/[id]`)
- Dynamic route `/events/[id]`.
- Displays full title, detailed description, venue location, ISO date formatted cleanly, category badge, and status pill.
- Lists all sessions belonging to the event retrieved via `GET /api/events/:id/sessions`.
- Interactive session cards that trigger the **Session Details Modal**.
- 404 state when the event ID does not exist.

### 4. Page 4 — Session Details
- Implemented as both:
  1. An instant **Interactive Modal** (`SessionModal.tsx`) on the event details page.
  2. A dedicated **Direct Route** (`/events/[id]/sessions/[sessionId]`) fetching `GET /api/events/:id/sessions/:sessionId`.
- Displays session title, start time, end time, room, and back links to the parent event.

### 5. Page 5 — Create Event (`/events/create-event`)
- Form with fields:
  - **Title** (Text with validation)
  - **Description** (Textarea with minimum character validation)
  - **Location** (Text with venue validation)
  - **Event Date** (Datetime picker, serialized to ISO 8601 string)
  - **Category** (Dropdown selection)
  - **Publish Immediately** (Toggle switch)
- Full client-side validation showing error messages under invalid fields.
- Submits `POST /api/events` with required authorization headers (`x-api-key`, `x-user-role`).
- Displays a dismissible green success notification with direct links to view the created event.

---

## 🧪 Testing Checklist Verification

| No. | Test Scenario | Verified Result | Status |
| :---: | :--- | :--- | :---: |
| 1 | Open Home Page | Dashboard hero & upcoming events load | ✅ PASS |
| 2 | Open All Events | Events catalog displays paginated cards | ✅ PASS |
| 3 | Filter by Category | Only events of selected category appear | ✅ PASS |
| 4 | Filter by Location | Events matching location text appear | ✅ PASS |
| 5 | Search by Title | Instant frontend filtering by title | ✅ PASS |
| 6 | Change Sorting | Event order changes by date or title | ✅ PASS |
| 7 | Navigate Pagination | Next/Previous and page numbers update list | ✅ PASS |
| 8 | Open Event Details | `/events/evt-101` shows full details | ✅ PASS |
| 9 | View Event Sessions | Sessions list appears under event details | ✅ PASS |
| 10 | Open Invalid Event ID | Styled 404 "Event Not Found" message displayed | ✅ PASS |
| 11 | Submit Valid Event | Event created in backend; success banner shown | ✅ PASS |
| 12 | Submit Incomplete Form | Inline validation errors explain required fields | ✅ PASS |
| 13 | Backend Stopped | Error state alert displayed without crashing | ✅ PASS |

---

## 👥 Authors & License

Developed for **CodeOps Module 4 — Campus Events Application Frontend Project**.
Released under the MIT License.
