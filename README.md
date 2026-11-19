# Campus Events API

A robust, modular RESTful API built with **NestJS** and **TypeScript** for college students to discover campus events, view event details, and browse session schedules.

**GitHub Repository**: [https://github.com/Seya-prog/Campus-events-api](https://github.com/Seya-prog/Campus-events-api)

Built for the **CodeOps Module 4 — Day 56 Practical Exercise**: Routing, Controllers, Parameters, Filtering, and Pagination.

---

## Table of Contents

- [Overview & Scenario](#overview--scenario)
- [Architecture & Responsibilities](#architecture--responsibilities)
- [Middleware Architecture](#middleware-architecture)
- [Guards & Authorization](#guards--authorization)
- [Project Setup & Running](#project-setup--running)
- [API Endpoints](#api-endpoints)
- [Filtering, Sorting, and Pagination](#filtering-sorting-and-pagination)
- [Stretch Challenges Implemented](#stretch-challenges-implemented)
- [Test Suite & Documentation](#test-suite--documentation)
- [Reflection Questions & Answers](#reflection-questions--answers)

---

## Overview & Scenario

The College Campus Events API allows students to:
1. Discover campus events across categories (technology, career, arts, sports).
2. Filter events by category, location, and publication status.
3. Sort events chronologically or alphabetically with customizable page limits.
4. View upcoming events and specific event details.
5. Browse multi-session schedules under each event (with relational integrity validation).
6. Create new events with full payload validation and appropriate HTTP status codes.

### Seed Data
The application includes in-memory storage seeded with **6 sample events** and **5 sessions** distributed across events:
- `evt-101`: *Intro to Cloud Computing* (Technology, 2 sessions: `ses-201`, `ses-202`)
- `evt-102`: *Campus Career Fair 2026* (Career, 2 sessions: `ses-203`, `ses-204`)
- `evt-103`: *AI & Machine Learning Symposium* (Technology, 1 session: `ses-205`)
- `evt-104`: *Annual Hackathon Orientation* (Technology, past event)
- `evt-105`: *Spring Music & Arts Gala* (Arts, draft / `isPublished: false`)
- `evt-106`: *Intramural Basketball Championship* (Sports)

---

## Architecture & Responsibilities

The codebase follows strict separation of concerns:

```
src/
├── app.controller.ts             # Health check root endpoint
├── app.module.ts                 # Root application module wiring + global middleware
├── main.ts                       # Bootstrap with /api prefix and global ValidationPipe
├── common/
│   ├── decorators/
│   │   └── roles.decorator.ts             # Custom @Roles(...) metadata decorator
│   ├── guards/
│   │   ├── api-key.guard.ts               # Protects mutating routes via X-API-KEY header
│   │   ├── api-key.guard.spec.ts          # ApiKeyGuard unit tests
│   │   ├── roles.guard.ts                 # Role-based authorization guard via Reflector
│   │   └── roles.guard.spec.ts            # RolesGuard unit tests
│   └── middleware/
│       ├── request-id.middleware.ts       # Assigns or forwards X-Request-Id header
│       ├── logger.middleware.ts           # HTTP method, URL, duration, status logger
│       ├── events-audit.middleware.ts     # Feature-scoped audit header middleware
│       ├── request-id.middleware.spec.ts  # RequestId middleware unit tests
│       ├── logger.middleware.spec.ts      # Logger middleware unit tests
│       └── events-audit.middleware.spec.ts# EventsAudit middleware unit tests
└── events/
    ├── dto/
    │   ├── create-event.dto.ts       # Validation decorators for event creation
    │   ├── find-events-query.dto.ts  # Validation and type transformation for query params
    │   └── paginated-events.dto.ts   # Interface for consistent paginated response
    ├── entities/
    │   ├── event.entity.ts           # Event model interface
    │   └── session.entity.ts         # Session model interface
    ├── events.controller.ts          # HTTP routing, @Param/@Query/@Body decorators, @UseGuards
    ├── events.module.ts              # Feature module encapsulation + scoped middleware
    ├── events.service.ts             # In-memory storage, filtering, sorting, pagination logic
    ├── events.controller.spec.ts     # Controller unit tests
    └── events.service.spec.ts        # Service unit tests
test/
├── app.e2e-spec.ts               # Root e2e tests
└── events.e2e-spec.ts            # Full e2e test suite covering all 11+ scenarios, middleware & guards
```

- **Module (`EventsModule`)**: Wires controllers and services; encapsulates feature dependencies and configures feature-scoped middleware.
- **Controller (`EventsController`)**: Handles HTTP requests, extracts parameters via `@Param()`, `@Query()`, and `@Body()`, protects routes with `@UseGuards()`, sets headers (`X-Total-Count`), and delegates business logic to the service.
- **Service (`EventsService`)**: Encapsulates business logic, data persistence, filtering, non-mutating sorting, and pagination offset calculations.
- **DTOs (`Data Transfer Objects`)**: Validates input shapes using `class-validator` and `class-transformer`.
- **Middleware**: Intercepts the HTTP request-response cycle for tracing, structured logging, and audit tagging.
- **Guards**: Enforces authentication (`ApiKeyGuard`) and authorization (`RolesGuard`) before route handlers execute.

---

## Middleware Architecture

The application demonstrates both **global middleware** and **feature-scoped middleware** using NestJS `NestModule` and `MiddlewareConsumer`:

### 1. Request ID Middleware (`RequestIdMiddleware`)
- **Location**: `src/common/middleware/request-id.middleware.ts`
- **Scope**: Applied globally to all routes (`*`) via `AppModule`.
- **Purpose**: Generates a cryptographically secure UUID (`node:crypto.randomUUID()`) or preserves an incoming client-provided `x-request-id` header.
- **Effect**: Attaches the request ID to both `req.headers['x-request-id']` and the outgoing response header `X-Request-Id`, enabling distributed request tracing across services and log records.

### 2. Request Logger Middleware (`LoggerMiddleware`)
- **Location**: `src/common/middleware/logger.middleware.ts`
- **Scope**: Applied globally to all routes (`*`) via `AppModule`.
- **Purpose**: Captures request metadata (HTTP method, original URL, client IP, user agent, and request ID) and listens to the response `finish` event to calculate precise execution duration in milliseconds.
- **Format**:
  ```
  [ReqID: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d] GET /api/events 200 - 15ms [Mozilla/5.0...] - 127.0.0.1
  ```
- **Log Levels**: Dispatches to `Logger.error()` for $5xx$, `Logger.warn()` for $4xx$, and `Logger.log()` for $2xx/3xx$.

### 3. Events Audit Middleware (`EventsAuditMiddleware`)
- **Location**: `src/common/middleware/events-audit.middleware.ts`
- **Scope**: Scoped specifically to `EventsController` via `EventsModule`.
- **Purpose**: Demonstrates route-specific middleware registration in NestJS; tags responses with `X-Feature-Module: CampusEvents` and records module-level access events.

---

## Guards & Authorization

Guards implement NestJS `CanActivate` to control route access before the handler is invoked:

### 1. API Key Guard (`ApiKeyGuard`)
- **Location**: `src/common/guards/api-key.guard.ts`
- **Applied on**: `POST /api/events` via `@UseGuards(ApiKeyGuard)`
- **Header Required**: `x-api-key: campus-admin-key` (or configurable via `process.env.API_KEY`)
- **Behavior**:
  - Valid key $\to$ Request proceeds to event creation handler (`201 Created`).
  - Missing or invalid key $\to$ Throws `401 Unauthorized` with an explanatory message:
    ```json
    {
      "statusCode": 401,
      "message": "Unauthorized: Missing or invalid API key. Please provide header 'x-api-key: campus-admin-key'",
      "error": "Unauthorized"
    }
    ```

### 2. Roles Guard (`RolesGuard`) & `@Roles()` Decorator
- **Location**: `src/common/guards/roles.guard.ts` and `src/common/decorators/roles.decorator.ts`
- **Purpose**: Demonstrates metadata-driven role authorization using NestJS `Reflector`.
- **Behavior**: Evaluates `@Roles('admin', ...)` metadata against the request's user role (e.g. `x-user-role: admin`), throwing `403 Forbidden` if permissions are insufficient.

---

## Project Setup & Running

### Prerequisites
- **Node.js**: v20+ or v22+
- **npm** or **pnpm**

### Installation

```bash
npm install --legacy-peer-deps
```

### Running the Application

```bash
# Development watch mode
npm run start:dev

# Production build and run
npm run build
npm run start:prod
```
The API will be accessible at: `http://localhost:3000/api`

### Running Tests

```bash
# Unit tests (Vitest)
npm run test

# End-to-end tests (Vitest + Supertest)
npm run test:e2e

# Code style and linting (oxlint)
npm run lint
```

---

## API Endpoints

All endpoints are registered under the global prefix `/api`.

| Method | Endpoint | Description | Status Code |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | List events with filtering, sorting, and pagination | `200 OK` |
| `GET` | `/api/events/upcoming` | Events with date today or later *(static route)* | `200 OK` |
| `GET` | `/api/events/published` | Events with `isPublished: true` *(stretch route)* | `200 OK` |
| `GET` | `/api/events/:id` | Single event by ID | `200 OK` / `404 Not Found` |
| `GET` | `/api/events/:id/sessions` | All sessions for an event | `200 OK` / `404 Not Found` |
| `GET` | `/api/events/:id/sessions/:sessionId` | Specific session for an event | `200 OK` / `404 Not Found` |
| `POST` | `/api/events` | Create new event from validated body | `201 Created` / `400 Bad Request` |

> [!IMPORTANT]
> **Static Route Registration Order**: Static routes such as `/api/events/upcoming` and `/api/events/published` are defined in `EventsController` **before** the dynamic route `/api/events/:id`. This prevents the router from treating `"upcoming"` or `"published"` as an event ID parameter.

---

## Filtering, Sorting, and Pagination

### 1. Filtering (Applied First)
Matches query parameters against the event dataset:
- `category`: Exact match, case-insensitive (e.g. `?category=technology`).
- `location`: Substring match, case-insensitive (e.g. `?location=main` matches `"Main Hall"`).
- `isPublished`: Boolean filter (e.g. `?isPublished=true`).
- `search` *(stretch)*: Matches keyword anywhere in event title.
- `dateFrom` & `dateTo` *(stretch)*: ISO 8601 date boundary comparisons.

### 2. Sorting (Applied Second)
Sorts a **shallow copy** (`[...filtered]`) of the dataset so seed data remains unmodified:
- `sortBy`: Accepts `'eventDate'` or `'title'`. Unsupported fields return `400 Bad Request`.
- `order`: Accepts `'asc'` (default) or `'desc'`. Invalid order returns `400 Bad Request`.

### 3. Pagination (Applied Third)
Slices the sorted array using zero-based index math:

$$\text{offset} = (\text{page} - 1) \times \text{limit}$$
$$\text{start} = \text{offset}$$
$$\text{end} = \text{start} + \text{limit}$$
$$\text{items} = \text{sortedArray.slice}(\text{start}, \text{end})$$
$$\text{totalPages} = \lceil\text{total} / \text{limit}\rceil$$

### Consistent Response Format

```json
{
  "items": [
    {
      "id": "evt-101",
      "title": "Intro to Cloud Computing",
      "description": "A beginner-friendly campus workshop on cloud computing concepts...",
      "location": "Engineering Block, Room 2",
      "eventDate": "2026-12-04T09:00:00.000Z",
      "category": "technology",
      "isPublished": true
    }
  ],
  "total": 6,
  "page": 1,
  "limit": 1,
  "totalPages": 6
}
```

---

## Stretch Challenges Implemented

1. **Title Search (`?search=...`)**: Case-insensitive substring matching against event titles.
2. **Date Range Filters (`?dateFrom=...` & `?dateTo=...`)**: Filters events within an ISO date window.
3. **Strict Sort Field Validation**: Returns `400 Bad Request` if an unsupported sort field or order is provided.
4. **Dedicated Published Route (`GET /api/events/published`)**: Returns only published events.
5. **Response Header (`X-Total-Count`)**: Returns total matching event count in the HTTP response header via `@Res({ passthrough: true })`.

---

## Test Suite & Documentation

A ready-to-run REST Client collection is provided in [`requests.http`](file:///c:/Users/DELL/campus-events-api/requests.http).

### Documented Test Results

| No. | Test Case | HTTP Request | Expected Status | Result Details |
| :---: | :--- | :--- | :---: | :--- |
| **1** | Get all events | `GET /api/events` | `200 OK` | Returns paginated items (page 1, limit 5), `total: 6`, `totalPages: 2`, `X-Total-Count: 6`. |
| **2** | Filter by category | `GET /api/events?category=technology` | `200 OK` | Returns 3 matching technology events. |
| **3** | Filter by publication status | `GET /api/events?isPublished=true` | `200 OK` | Returns 5 published events; excludes draft `evt-105`. |
| **4** | Sort and paginate | `GET /api/events?sortBy=eventDate&order=asc&page=2&limit=2` | `200 OK` | Returns 2 items on page 2 in chronological order. |
| **5** | Get upcoming events | `GET /api/events/upcoming` | `200 OK` | Returns 5 events with dates $\ge$ today; excludes past event `evt-104`. |
| **6** | Get existing event | `GET /api/events/evt-101` | `200 OK` | Returns event `evt-101` details. |
| **7** | Request missing event | `GET /api/events/not-real` | `404 Not Found` | Returns `404 Not Found` with clear error message. |
| **8** | Get sessions for event | `GET /api/events/evt-101/sessions` | `200 OK` | Returns 2 sessions (`ses-201`, `ses-202`). |
| **9** | Get session under event | `GET /api/events/evt-101/sessions/ses-201` | `200 OK` | Returns session `ses-201` details. |
| **9b**| Cross-event session check | `GET /api/events/evt-101/sessions/ses-203` | `404 Not Found` | Returns 404 because `ses-203` belongs to `evt-102`. |
| **10**| Create valid event | `POST /api/events` | `201 Created` | Creates event, generates ID, and returns new event. |
| **11**| Create invalid event | `POST /api/events` (missing title) | `400 Bad Request` | Returns 400 with validation failure message. |
| **12**| Keyword search | `GET /api/events?search=Cloud` | `200 OK` | Returns event `evt-101`. |
| **13**| Date range filter | `GET /api/events?dateFrom=2026-11-01&dateTo=2026-11-30` | `200 OK` | Returns November 2026 events. |
| **14**| Unsupported sort field | `GET /api/events?sortBy=invalidField` | `400 Bad Request` | Rejects unsupported sort field. |
| **15**| Published route | `GET /api/events/published` | `200 OK` | Returns all published events. |
| **16**| ParseIntPipe valid query | `GET /api/events/example?page=2` | `200 OK` | Returns `{"page":2,"message":"Page received successfully"}`. |
| **17**| ParseIntPipe invalid query | `GET /api/events/example?page=hello` | `400 Bad Request` | Returns 400 validation error (Validation failed via ParseIntPipe). |
| **18**| TimingInterceptor measurement | `GET /api/events` | `200 OK` | Logs execution start and duration in console. |

---

## 🔄 NestJS Request Lifecycle: How the Four Concepts Work Together

```
Client Request
      │
      ▼
┌───────────────┐
│  Middleware   │  ---> Assigns X-Request-Id, logs HTTP method, URL, and audit tag
└───────┬───────┘
        ▼
┌───────────────┐
│     Guard     │  ---> ApiKeyGuard & RolesGuard check permissions (CanActivate)
└───────┬───────┘
        ▼
┌───────────────┐
│  Interceptor  │  ---> (Pre) Records request start timestamp via RxJS
└───────┬───────┘
        ▼
┌───────────────┐
│     Pipe      │  ---> ValidationPipe & ParseIntPipe validate/transform payload & query
└───────┬───────┘
        ▼
┌───────────────┐
│  Controller   │  ---> EventsController maps HTTP method to appropriate handler
└───────┬───────┘
        ▼
┌───────────────┐
│    Service    │  ---> EventsService executes domain business logic & data persistence
└───────┬───────┘
        ▼
┌───────────────┐
│  Interceptor  │  ---> (Post) Calculates duration in ms via RxJS tap()
└───────┬───────┘
        ▼
┌───────────────┐
│ Exception     │  ---> Catches and transforms unhandled exceptions into formatted HTTP errors
│ Filter        │
└───────┬───────┘
        │
        ▼
 HTTP Response
```

### Complete Example Flow: `POST /api/events`
1. **Step 1 — Middleware (`LoggerMiddleware` & `EventsAuditMiddleware`)**:
   Captures the incoming request, attaches `X-Request-Id: 25729671-fb36-...`, and logs `POST /api/events`.
2. **Step 2 — Guard (`ApiKeyGuard` & `RolesGuard`)**:
   Verifies `x-api-key: campus-admin-key` and checks `x-user-role: organizer`. Rejects with `401 Unauthorized` or `403 Forbidden` if missing.
3. **Step 3 — Interceptor (`TimingInterceptor`)**:
   Captures start timestamp (`Date.now()`) and logs `Request started: POST /api/events`.
4. **Step 4 — Pipe (`ValidationPipe`)**:
   Validates `CreateEventDto` (`title`, `description`, `location`, `eventDate`, `category`, `isPublished`). If title is missing or date is not ISO 8601, throws `400 Bad Request`.
5. **Step 5 — Controller (`EventsController.create`)**:
   Receives the validated DTO body.
6. **Step 6 — Service (`EventsService.create`)**:
   Generates a unique ID (`evt-...`), sets default publication status, and saves the new event into the in-memory array.
7. **Step 7 — Interceptor (`TimingInterceptor` post-handler)**:
   The RxJS `tap()` operator fires upon completion and logs `Request completed in 8ms [POST /api/events]`.
8. **Step 8 — Response**:
   NestJS sends HTTP `201 Created` with the JSON event object back to the client.

---

## 🎯 Backend Testing Checklist

| No. | Test | HTTP Request / Action | Expected Result | Verified Status |
| :---: | :--- | :--- | :--- | :---: |
| **1** | GET all events | `GET /api/events` | `200 OK` with paginated event list | ✅ PASS |
| **2** | Filter by category | `GET /api/events?category=technology` | Matching technology events | ✅ PASS |
| **3** | Filter by publication status | `GET /api/events?isPublished=true` | Published events only | ✅ PASS |
| **4** | Sort and paginate | `GET /api/events?sortBy=eventDate&order=asc&page=2&limit=2` | Correct ordering and page | ✅ PASS |
| **5** | Get upcoming events | `GET /api/events/upcoming` | Events dated today or later | ✅ PASS |
| **6** | Get existing event | `GET /api/events/evt-101` | `200 OK` with event details | ✅ PASS |
| **7** | Get missing event | `GET /api/events/not-real` | `404 Not Found` | ✅ PASS |
| **8** | Get event sessions | `GET /api/events/evt-101/sessions` | Related sessions list | ✅ PASS |
| **9** | Create valid event | `POST /api/events` (with key & role) | `201 Created` with new event | ✅ PASS |
| **10**| Create invalid event | `POST /api/events` (missing title) | `400 Bad Request` | ✅ PASS |
| **11**| Middleware | `GET /api/events` | Request method, URL & duration logged | ✅ PASS |
| **12**| Guard | `POST /api/events` (without `x-api-key`) | `401 Unauthorized` | ✅ PASS |
| **13**| Interceptor | `GET /api/events` | Execution duration logged via `TimingInterceptor` | ✅ PASS |
| **14**| ParseIntPipe | `GET /api/events/example?page=hello` | `400 Bad Request` | ✅ PASS |
| **15**| ValidationPipe | `POST /api/events` (empty body) | `400 Bad Request` with field validation errors | ✅ PASS |

---

## 🎓 Backend Viva Questions & Comprehensive Answers

### 1. What is middleware, and when does it run?
**Answer**: Middleware is a function or `@Injectable()` class implementing `NestMiddleware` that has access to the Express request (`req`), response (`res`), and the `next()` function in the request-response cycle. It runs **first** before route guards, interceptors, pipes, and route handlers. It is ideal for general-purpose cross-cutting concerns such as logging, attaching correlation IDs (`X-Request-Id`), parsing headers, or CORS configuration.

### 2. Why do we call `next()` inside middleware?
**Answer**: `next()` is a callback passed by the underlying Express engine that passes control to the next middleware in the pipeline, or to route resolution if all middleware has completed. If middleware does not invoke `next()` and does not terminate the request with a response (`res.send()` / `res.end()`), the HTTP request hangs indefinitely and eventually times out.

### 3. What is a request ID, and how can middleware attach one to a request?
**Answer**: A Request ID (Correlation ID) is a unique token (typically a UUID) assigned to an incoming HTTP request so that all log statements, database queries, and downstream microservice calls associated with that specific request can be traced together. In NestJS, middleware attaches it by inspecting `req.headers['x-request-id']` (preserving any client-provided ID) or generating a new one with `crypto.randomUUID()`. The middleware sets both `req.headers['x-request-id']` and `res.setHeader('X-Request-Id', id)`, making it available to downstream loggers and clients.

### 4. What is a guard?
**Answer**: A guard is a class annotated with `@Injectable()` that implements the `CanActivate` interface. Guards have a single responsibility: they determine whether a given request should be permitted to reach the route handler based on runtime conditions (such as permissions, API keys, JWT tokens, or user roles).

### 5. What does `CanActivate` do?
**Answer**: `CanActivate` is the core interface required by all NestJS guards. It declares a single method `canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean>`. If it returns `true`, NestJS permits the request to proceed. If it returns `false`, NestJS automatically aborts the request and responds with `403 Forbidden` (or throws an explicit exception such as `UnauthorizedException` for 401).

### 6. What is the difference between authentication and authorization?
**Answer**:
- **Authentication (AuthN)**: "Who are you?" Verifies the identity of the client or user (e.g., verifying a valid API key via `ApiKeyGuard`, or verifying a signed JWT token).
- **Authorization (AuthZ)**: "What are you allowed to do?" Verifies whether the authenticated identity has sufficient permissions or roles to perform the requested operation (e.g., checking if the user role is `admin` via `RolesGuard` before allowing `DELETE /api/events/:id`).

### 7. What is an interceptor?
**Answer**: An interceptor is an `@Injectable()` class implementing `NestInterceptor`. Inspired by Aspect-Oriented Programming (AOP), interceptors allow developers to bind extra logic **before** and **after** method execution. They can transform returned data, measure execution timing, cache responses, or handle timeouts.

### 8. What does `next.handle()` do?
**Answer**: In an interceptor, `next` is an instance of `CallHandler`. Invoking `next.handle()` triggers the next handler in the interceptor chain or executes the actual controller method. It returns an RxJS `Observable` containing the response stream produced by the controller.

### 9. Why do we use `tap()` in an interceptor?
**Answer**: `tap()` is an RxJS operator used to execute a side-effect (such as logging response times or recording metrics) when the Observable emits a value or completes, without mutating or altering the underlying data stream itself.

### 10. What is a pipe?
**Answer**: A pipe is an `@Injectable()` class implementing `PipeTransform`. Pipes operate on the arguments passed into a controller method right before the method executes. They have two primary use cases:
1. **Transformation**: Converting input data to the desired format/type (e.g., parsing a string to an integer).
2. **Validation**: Evaluating input data against validation schemas or DTO decorators, throwing a `400 Bad Request` if invalid.

### 11. What is the difference between `ParseIntPipe` and `ValidationPipe`?
**Answer**:
- **`ParseIntPipe`**: A built-in parameter-level transformation pipe that specifically converts a string into a JavaScript integer. If the string contains non-numeric characters (e.g., `"hello"`), it immediately throws `400 Bad Request`.
- **`ValidationPipe`**: A comprehensive validation and transformation pipe (often applied globally) that leverages `class-validator` and `class-transformer` to validate complex object bodies and query DTOs against class decorator rules (`@IsString()`, `@IsNotEmpty()`, `@Min()`).

### 12. What is a DTO?
**Answer**: A **Data Transfer Object (DTO)** is an object that defines how data is transmitted over the wire between the client and the server. In NestJS TypeScript, DTOs are written as classes (not interfaces) so that metadata decorators from `class-validator` and `class-transformer` remain available at runtime for automated validation and whitelisting.

### 13. Why should validation happen before the service processes data?
**Answer**: Validating input at the HTTP transport boundary (via Pipes) prevents corrupted, malformed, or hostile payloads from reaching internal business logic and databases. It ensures that services only execute under valid domain preconditions, protects data integrity, and produces uniform, standardized `400 Bad Request` responses for clients.

### 14. What is the difference between a controller and a service?
**Answer**:
- **Controller**: Acts as the HTTP transport layer. It binds routes, parses headers/parameters, triggers guards and validation pipes, sets response status codes/headers, and delegates work to services.
- **Service**: Implements pure domain business logic, data access, algorithmic transformations, and relational integrity. Services are independent of the HTTP context and can be called from controllers, microservice listeners, WebSockets, or background jobs.

### 15. What happens when a request fails validation?
**Answer**: When input fails validation in a NestJS pipe (e.g., `ValidationPipe` or `ParseIntPipe`), NestJS immediately halts request execution, prevents the controller handler from running, and throws a `BadRequestException`. The exception filter catches this and formats a standardized JSON response with HTTP status `400 Bad Request`, detailing the validation error messages.

### 16. Can a request pass middleware and still be rejected by a guard?
**Answer**: **Yes, absolutely**. Middleware runs first in the request lifecycle and inspects or decorates the request without evaluating route permissions. A request will cleanly execute all middleware, but when it reaches the Guard stage, the guard evaluates `canActivate()`. If the user is unauthenticated or lacks the required role, the guard throws `401 Unauthorized` or `403 Forbidden`, halting the request before it ever reaches interceptors, pipes, or the controller.

### 17. How do middleware, guards, interceptors, and pipes differ?
**Answer**:
| Component | Primary Question | Lifecycle Order | Access Level | Primary Use Case |
| :--- | :--- | :---: | :--- | :--- |
| **Middleware** | *What should happen to the request first?* | 1st | Low-level `req`, `res`, `next()` | Logging, request IDs, CORS, basic header inspection |
| **Guard** | *Is this request allowed to continue?* | 2nd | `ExecutionContext` | Authentication (API keys, JWT) & Authorization (Roles) |
| **Interceptor** | *What logic should run before and after the handler?* | 3rd & 5th | Wraps execution stream via RxJS | Execution timing, response transformation, caching |
| **Pipe** | *Is the incoming parameter/body data valid and properly typed?* | 4th | Method arguments & metadata | Type casting (`ParseIntPipe`), DTO validation (`ValidationPipe`) |

---

## Reflection Questions & Answers

### 1. What is the difference between a path parameter and a query parameter? Give one example of each.
- **Path Parameter**: A path parameter is an integral segment of the URL path hierarchy used to identify a specific, unique resource. The route pattern cannot match without it.
  - *Example*: In `GET /api/events/evt-101`, `:id` (`evt-101`) is a path parameter identifying one distinct event.
- **Query Parameter**: A query parameter is an optional key-value pair appended to the URL after a question mark (`?`) used to filter, sort, paginate, or search a resource collection without altering the resource endpoint.
  - *Example*: In `GET /api/events?category=technology&limit=5`, `category` and `limit` are query parameters modifying how the collection is filtered and partitioned.

### 2. Why should `/upcoming` be declared before `/:id`?
NestJS and Express evaluate route definitions sequentially from top to bottom. If the parameterized route `GET /api/events/:id` is registered first, any incoming request to `/api/events/upcoming` will match `/:id`, assigning the literal string `"upcoming"` as the parameter value for `id`. The service then looks for an event with `id = "upcoming"`, fails to find it, and returns a `404 Not Found`. Declaring the static route `GET /api/events/upcoming` first ensures exact route matching takes precedence.

### 3. Why should filtering happen before pagination?
Pagination divides a dataset into pages based on the total number of items matching the client's criteria. If pagination occurred before filtering, only the requested slice (e.g., first 5 events) would be selected from the entire database, and filters would only be applied to those 5 items. If none of those 5 items matched the filter (even if dozens of matching events existed on subsequent pages), the API would falsely return an empty page and an incorrect total count. Filtering first isolates the complete subset of matching records, ensuring accurate `total` count, correct `totalPages` calculation, and complete result sets across pages.

### 4. If page = 3 and limit = 5, what is the offset and which array index starts the page?
- **Offset Calculation**:
  $$\text{offset} = (\text{page} - 1) \times \text{limit} = (3 - 1) \times 5 = 2 \times 5 = 10$$
- **Starting Array Index**:
  In zero-based indexing, array index **10** starts the page. The slice begins at index `10` and ends at index `15` (`array.slice(10, 15)`), retrieving the 5 items corresponding to indices `10`, `11`, `12`, `13`, and `14`.

### 5. Why should the controller call the service instead of containing all business logic?
Separating the controller and service enforces the **Single Responsibility Principle (SRP)**:
- **Controller Layer**: Responsible solely for the HTTP transport boundary—listening to routes, parsing and validating incoming request parameters (`@Param`, `@Query`, `@Body`), returning HTTP response codes, and setting response headers.
- **Service Layer**: Responsible for business rules, data access, filtering, sorting algorithms, and relational validation.
- **Benefits**:
  1. *Testability*: Service methods can be unit-tested directly in plain TypeScript without mocking HTTP requests, responses, or headers.
  2. *Reusability*: Service logic can be reused across REST controllers, WebSockets, background cron jobs, or CLI commands.
  3. *Maintainability*: Changes to transport format do not affect domain logic, and vice versa.

### 6. What status code should be returned when an event does not exist, and why?
**`404 Not Found`**.
The HTTP 404 status code signifies that the server cannot locate the specific resource requested by the URI. When a client requests `GET /api/events/not-real`, the server successfully parses the request but finds no entity matching that ID. Returning `404 Not Found` accurately informs the client that the targeted resource does not exist, distinguishing it from `400 Bad Request` (client syntax error in request payload or parameter types) and `500 Internal Server Error` (an unhandled server failure).
