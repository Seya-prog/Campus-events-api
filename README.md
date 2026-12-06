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

---

## Authentication with JWT (Module 4, Day 61)

Replaced temporary API-key authentication with production-grade, state-of-the-art **JSON Web Token (JWT) Authentication** featuring **Argon2id password hashing**, **refresh token rotation**, **global route protection via `APP_GUARD`**, and **Swagger Bearer documentation**.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Controller as AuthController
    participant Guard as JwtAuthGuard (Global)
    participant Service as AuthService
    participant Users as UsersService
    participant Argon2
    participant JWT as JwtService

    %% Registration
    Note over Client,Users: 1. User Registration Flow
    Client->>Controller: POST /api/auth/register { email, password }
    Controller->>Service: register(dto)
    Service->>Users: findByEmail(email)
    Users-->>Service: undefined (not registered)
    Service->>Argon2: hash(password)
    Argon2-->>Service: passwordHash
    Service->>Users: create({ email, passwordHash })
    Users-->>Service: user
    Service-->>Client: 201 Created { id, email, roles } (Safe - no hashes)

    %% Login
    Note over Client,Users: 2. Authentication & Token Issuance
    Client->>Controller: POST /api/auth/login { email, password }
    Controller->>Service: login(dto)
    Service->>Users: findByEmail(email)
    Users-->>Service: user
    Service->>Argon2: verify(passwordHash, password)
    Argon2-->>Service: matches (true)
    Service->>JWT: signAsync(accessPayload, 15m)
    Service->>JWT: signAsync(refreshPayload, 7d)
    Service->>Argon2: hash(refreshToken)
    Argon2-->>Service: refreshHash
    Service->>Users: setRefreshHash(id, refreshHash)
    Service-->>Client: 200 OK { accessToken, refreshToken }

    %% Protected Route
    Note over Client,Users: 3. Accessing Protected Route
    Client->>Guard: GET /api/auth/me (Authorization: Bearer <token>)
    Guard->>Guard: Reflector.getAllAndOverride(IS_PUBLIC) -> false
    Guard->>JWT: Passport JWT Strategy verify(token, JWT_ACCESS_SECRET)
    JWT-->>Guard: req.user = { id, email, roles }
    Guard->>Controller: Allow request to execute
    Controller-->>Client: 200 OK req.user

    %% Refresh Rotation
    Note over Client,Users: 4. Refresh Token Rotation
    Client->>Controller: POST /api/auth/refresh { refreshToken }
    Controller->>Service: refresh(token)
    Service->>JWT: verifyAsync(token, JWT_REFRESH_SECRET)
    Service->>Users: findById(payload.sub)
    Service->>Argon2: verify(user.refreshHash, token)
    Argon2-->>Service: matches (true)
    Service->>JWT: Mint new accessToken & rotated refreshToken
    Service->>Argon2: hash(newRefreshToken)
    Service->>Users: setRefreshHash(id, newRefreshHash)
    Service-->>Client: 200 OK { accessToken, newRefreshToken }

    %% Logout
    Note over Client,Users: 5. Secure Logout
    Client->>Controller: POST /api/auth/logout (Bearer <token>)
    Controller->>Service: logout(req.user.id)
    Service->>Users: setRefreshHash(id, null)
    Service-->>Client: 200 OK { message: "Logged out" }
```

### Key Security & Architecture Implementation Details

1. **Password Hashing with Argon2**:
   - Passwords are never stored in plaintext. They are hashed using `argon2.hash()` with secure salt generation and verified via `argon2.verify()`.
   - The User model stores `passwordHash` and `refreshHash`. Response DTOs explicitly exclude sensitive hashes.

2. **Dual-Token Architecture (Access & Refresh)**:
   - **Access Token**: Short-lived (15 minutes), signed with `JWT_ACCESS_SECRET`, algorithm `HS256`. Payload contains `sub`, `email`, and `roles`.
   - **Refresh Token**: Long-lived (7 days), signed with a distinct secret `JWT_REFRESH_SECRET`, algorithm `HS256`. Payload contains only `sub` (minimal privilege).

3. **Refresh Token Rotation & Storage**:
   - Live refresh tokens are never stored in plaintext in the database. Only their Argon2 hash is stored (`refreshHash`).
   - Every successful refresh rotates both tokens: a new refresh token is minted, and its hash replaces the existing `refreshHash`. Reusing an old refresh token is immediately rejected with `401 Unauthorized`.

4. **Global Guard by Default (`APP_GUARD`)**:
   - Registered `JwtAuthGuard` globally in `AppModule` using NestJS `APP_GUARD`.
   - Every route across the entire application is protected by default.
   - Public endpoints explicitly opt out using the custom `@Public()` decorator:
     - `POST /api/auth/register` (`@Public()`)
     - `POST /api/auth/login` (`@Public()`)
     - `POST /api/auth/refresh` (`@Public()`)
     - `GET /api/events` and public event discovery endpoints (`@Public()`)
   - Protected endpoints (such as `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/events`, `DELETE /api/events/:id`) require valid authentication.

5. **Anti-Enumeration Credentials Check**:
   - `AuthService.login()` returns the identical error `UnauthorizedException('Invalid credentials')` whether the email does not exist or the password is incorrect, completely thwarting account enumeration attacks.

6. **Swagger Documentation with Bearer Auth**:
   - Swagger OpenAPI document configured with `.addBearerAuth()` in `src/main.ts`, enabling direct token-based testing through the interactive UI at `http://localhost:3000/api/docs`.

---

### Acceptance Checklist Results

| # | Requirement | Status | Verification Method |
|---|---|:---:|---|
| 1 | Register a new user successfully | **PASS** | `POST /api/auth/register` returns 201 with `id`, `email`, `roles` |
| 2 | Duplicate registration returns 409 Conflict | **PASS** | Throws `ConflictException('Email already registered')` |
| 3 | Invalid DTO returns 400 Bad Request | **PASS** | Validated via `class-validator` (@IsEmail, @MinLength) |
| 4 | Responses never expose passwordHash or refreshHash | **PASS** | Unit tests verify fields are completely omitted |
| 5 | Login succeeds and returns accessToken + refreshToken | **PASS** | `POST /api/auth/login` returns token pair |
| 6 | Unknown email and wrong password produce identical 401 | **PASS** | Both throw `UnauthorizedException('Invalid credentials')` |
| 7 | Tampered access token returns 401 | **PASS** | Passport JWT strategy fails HMAC verification |
| 8 | Refresh verifies stored hash and rotates tokens | **PASS** | Successfully returns new token pair and rotates hash |
| 9 | Reusing old refresh token returns 401 | **PASS** | Stored hash mismatch throws `UnauthorizedException` |
| 10 | Logout clears refresh hash | **PASS** | Sets `user.refreshHash` to `null` |
| 11 | Public routes work without token; protected do not | **PASS** | `@Public()` routes bypass global `JwtAuthGuard` |
| 12 | API-key guard replaced by JWT authentication | **PASS** | `EventsController` secured via global JWT + `RolesGuard` |
| 13 | No real secrets committed to Git | **PASS** | `.env` added to `.gitignore`, `.env.example` provided |

---

### Review Questions & Answers (Section 9)

#### 1. A JWT is encrypted, so can we safely put a customer's phone number in its payload?
**No.** A standard JWT is signed and Base64URL-encoded, not encrypted. Anyone who intercepts or reads the token can decode and inspect its payload using tools like `jwt.io` without needing the secret key. The cryptographic signature only proves that the payload has not been tampered with; it does not ensure confidentiality. Private or sensitive personally identifiable information (such as passwords, credit card numbers, or phone numbers) must never be stored in a standard JWT payload.

#### 2. Give one real situation where server-side sessions are preferable to JWTs.
Server-side sessions are preferable in systems that require **instant, centralized session revocation**, such as high-security banking portals, healthcare record management, or administrative control panels. With server-side sessions, an administrator can instantly revoke access or terminate a compromised session by deleting the session record in Redis or PostgreSQL. With stateless JWTs, an issued access token remains cryptographically valid until its expiration timestamp (`exp`), making immediate revocation without auxiliary state (like a distributed denylist) difficult.

#### 3. Why is SHA-256 not a suitable password-storage algorithm, even though it is useful for file checksums?
SHA-256 is an cryptographic hash algorithm engineered for speed and high throughput (ideal for verifying multi-gigabyte file checksums). However, hardware speed is an extreme vulnerability for passwords: modern GPUs and ASICs can compute billions of SHA-256 hashes per second, making brute-force and dictionary attacks trivially fast. Password storage requires a **slow, memory-hard, salted Key Derivation Function (KDF)** such as **Argon2id**, **bcrypt**, or **scrypt** that intentionally consumes configurable CPU cycles and RAM, making automated brute-force attacks computationally and economically infeasible.

#### 4. Why should unknown email and wrong password produce the same login response?
If the server returns different error messages (e.g., `"Email not found"` vs `"Incorrect password"`), an external attacker can automate requests against a dictionary of email addresses to discover which individuals are registered users of the platform (**User Enumeration Attack**). Returning the generic error `"Invalid credentials"` with HTTP `401 Unauthorized` in both cases conceals user existence and protects privacy.

#### 5. Why does the refresh token carry only the user ID while the access token carries roles?
- **Access tokens** are short-lived (e.g., 15 minutes) and sent with frequent API requests. Including roles (`roles: ['admin']`) allows services and guards to make rapid, stateless authorization decisions without querying the user store on every single request.
- **Refresh tokens** are long-lived (e.g., 7 days) and used exclusively to request a new token pair. If roles were embedded inside a long-lived refresh token, the permissions could become stale or revoked long before the token expires (e.g., if an employee is demoted or terminated). Carrying only the user ID (`sub`) ensures that every time a token pair is refreshed, the backend can query current roles fresh from the database.

#### 6. Does clearing the refresh hash instantly invalidate an already-issued access token?
**No.** Stateless access tokens are validated cryptographically by inspecting their signature and expiry timestamp (`exp`). Because the server does not check the database on every access-token verification, an access token that has already been issued will remain valid until its expiration time elapses (in our application, up to 15 minutes). Clearing the refresh hash prevents the holder from rotating or obtaining *new* tokens, but immediate revocation of current access tokens requires maintaining a revocation blacklist (e.g., in Redis) or checking token issuance timestamps against a user's `lastRevocationDate`.

---

## Authorization & Protected Routes (Module 4, Day 62)

Building on Day 61 authentication (`req.user`), Day 62 establishes fine-grained **authorization** using **Role-Based Access Control (RBAC)**, **Resource Ownership Checks**, and **Policy-Based Access Control (PBAC / ABAC)** with Addis Eats as the primary reference architecture.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant JwtGuard as JwtAuthGuard (APP_GUARD #1)
    participant RolesGuard as RolesGuard (APP_GUARD #2)
    participant PolicyGuard as OrderPolicyGuard (@UseGuards)
    participant Policy as OrderPolicy
    participant Controller as OrdersController
    participant Service as OrdersService

    Client->>JwtGuard: HTTP Request (Bearer token)
    Note over JwtGuard: 1. Authentication Check
    JwtGuard->>JwtGuard: Verifies JWT & populates req.user = { id, email, roles }
    JwtGuard->>RolesGuard: Request continues to RolesGuard

    Note over RolesGuard: 2. Role-Based Check (@Roles)
    RolesGuard->>RolesGuard: Reflector reads @Roles(). Checks req.user.roles.
    alt User lacks required role
        RolesGuard-->>Client: 403 Forbidden (Insufficient role)
    else Role verified or no @Roles
        RolesGuard->>PolicyGuard: Request continues to PolicyGuard
    end

    Note over PolicyGuard,Policy: 3. Policy & Ownership Check (@CheckPolicy)
    PolicyGuard->>Service: findOne(id) (Loads order once)
    PolicyGuard->>Policy: can(req.user, action, order)
    alt Policy refusal (e.g. stranger access)
        Policy-->>PolicyGuard: false
        Note over PolicyGuard: Privacy Rule: 404 instead of 403 to prevent ID harvesting
        PolicyGuard-->>Client: 404 Not Found (Order not found)
    else Policy allows
        Policy-->>PolicyGuard: true
        PolicyGuard->>PolicyGuard: req.order = order (reused; zero duplicate query)
        PolicyGuard->>Controller: Route handler executes
        Controller->>Service: Executes business logic
        Service-->>Controller: Returns response
        Controller-->>Client: 200 OK / 201 Created
    end
```

### Key Security & Architecture Implementation Details

1. **Role-Based Access Control (RBAC)**:
   - Evaluates roles (`customer`, `courier`, `restaurant`, `staff`) stored directly on the real authenticated user (`req.user`).
   - Registered as a global guard in `AppModule` immediately after `JwtAuthGuard`:
     ```ts
     providers: [
       { provide: APP_GUARD, useClass: JwtAuthGuard },
       { provide: APP_GUARD, useClass: RolesGuard },
     ]
     ```
   - Routes use `@Roles('staff')` or `@Roles('courier', 'staff')` (either role is permitted).

2. **Policy-Based Access Control (PBAC / ABAC)**:
   - A single cohesive policy class (`OrderPolicy`) combines **User identity**, **Resource ownership**, and **Resource lifecycle state**:
     - `read`: Allowed if user is the customer owner, assigned courier, fulfilling restaurant, or staff.
     - `cancel`: Allowed only if user is customer owner **AND** order status is `PENDING` (or staff).
     - `updateStatus`: Allowed only if user is assigned courier **AND** order is in `PREPARING` or `ON_THE_WAY` (or staff).
   - Enforces TypeScript compile-time exhaustiveness checking using a `never` default case (`const unreachable: never = action;`). Adding a new action without a policy implementation triggers a compiler error.

3. **403 Forbidden vs. 404 Not Found (Anti-Harvesting Privacy Standard)**:
   - Returning `403` on a stranger's resource reveals that the resource exists.
   - Standard Rule: **Return `404 Not Found` when a caller has no right to know whether a resource exists.** Return `403 Forbidden` only when existence is non-secret, but permission for that specific action is denied.
   - Formally documented in [docs/api-standard.md](file:///C:/Users/Admin/Campus-events-api/docs/api-standard.md).

4. **Defense in Depth (Guard vs. Service Boundary)**:
   - **Guards**: Enforce early refusal on HTTP routes before parameter parsing and controller execution.
   - **Services**: Enforce core business invariants across all callers (HTTP, WebSockets, background tasks). E.g., `OrdersService.cancel()` rejects cancelling a `DELIVERED` order with `409 Conflict`.

5. **Collection Identity Filtering (`GET /api/orders`)**:
   - Because route-level guards cannot automatically filter arrays, `OrdersService.findAll(req.user)` queries only the records belonging to the current caller:
     - Customers see only their own orders.
     - Couriers see only orders assigned to them.
     - Restaurants see only their restaurant's orders.
     - Staff members see the full system collection.

6. **OAuth 2.0 and OpenID Connect (OIDC)**:
   - Documented the 6-step Authorization Code Flow with PKCE, state parameter protection against CSRF, and ID token validation claims (`iss`, `aud`, `sub`, `email`, `exp`).

---

### Acceptance Checklist Results

| # | Requirement | Status | Verification Method |
|---|---|:---:|---|
| 1 | Authorization matrix matches written rules | **PASS** | Validated via `OrderPolicy` and `OrderPolicyGuard` |
| 2 | Stranger's order returns 404, not 403, under privacy rule | **PASS** | `GET /api/orders/1` by Dawit returns `404 Not Found` |
| 3 | `GET /orders` returns only the customer's orders | **PASS** | Almaz sees 3 orders; Dawit sees 2 orders |
| 4 | Adding an action without a policy implementation causes compiler error | **PASS** | Enforced by `const unreachable: never = action;` |
| 5 | At least four tests assert a refusal | **PASS** | 12 refusal tests in `order.policy.spec.ts` |
| 6 | API standard documents the 403/404 decision | **PASS** | Documented in `docs/api-standard.md` |

---

### Review Questions & Answers (Section 11)

#### 1. A customer requests another customer's order and receives 403. What can an attacker learn, and how can you prevent it?
**What an attacker learns**: A `403 Forbidden` confirms that the resource ID exists in the database and belongs to an active account. By automating sequential requests, an attacker can enumerate order volume, customer activity, and business scale (**Resource ID Harvesting**).  
**How to prevent it**: Return `404 Not Found` whenever a user has no right to see whether a resource exists. Internally, log the security event with the actual caller ID for audit and intrusion detection.

#### 2. You demote a user from staff to customer. When does it take effect if roles are in the token? Name two ways to make it sooner and their costs.
**When it takes effect**: The demotion does not take effect until the access token expires (in our app, up to 15 minutes), because stateless tokens carry a snapshot of roles from the moment of login.  
**Two ways to enforce it sooner**:
1. *Shorten access-token lifetime* (e.g. 2 to 5 minutes): Forces clients to refresh frequently. *Cost*: Higher volume of refresh requests to the backend.
2. *Validate roles against the database on each request* (inside `JwtStrategy.validate`): Instantly reflects role changes. *Cost*: Converts stateless token verification into a stateful database lookup on every single API request.

#### 3. Give one rule a role check cannot express. What extra information does it need?
**Rule**: *"A customer may cancel an order only while it is PENDING."*  
**Extra information needed**: A role check only knows the user is a `customer`. It needs:
1. The **resource owner ID** (`order.customerId === req.user.id`) to confirm ownership.
2. The **resource state** (`order.status === 'PENDING'`) to confirm the action is permissible.

#### 4. Why can ownership belong in a guard? When is a service check essential?
- **Ownership in a guard**: Allows fast, early refusal before pipes, validation, and route handlers execute, preventing unnecessary compute work and database locks.
- **Service check is essential**: Guards only protect HTTP routes. Non-HTTP callers (background queue workers, scheduled cron jobs, event-driven handlers, internal service-to-service calls) bypass guards completely. The service must enforce core business invariants (such as rejecting cancellation of a `DELIVERED` order) to guarantee system integrity regardless of entry point.

#### 5. Correct: “We use OAuth to log our users in.” What does OAuth do, and what does OIDC add?
**OAuth 2.0**: An authorization and delegation framework. It allows an application to request scoped access to user resources hosted on another service without obtaining the user's password. It issues an *access token* for API access, not proof of identity.  
**OpenID Connect (OIDC)**: An identity and authentication layer built on top of OAuth 2.0. It provides an *ID token* (a signed JWT containing verified identity claims such as `sub`, `email`, and `iss`) that reliably proves who the authenticated person is.

#### 6. Why does Addis Eats issue its own tokens after the provider callback?
External provider tokens (e.g. from Google or Apple) are intended exclusively for the provider's resource servers and do not contain Addis Eats domain-specific roles (`courier`, `restaurant`, `staff`), ownership scopes, or session revocation mechanisms. After verifying the external ID token, Addis Eats provisions or matches the internal user, determines their internal permissions, and issues its own access and refresh tokens.

---

## Campus Fair Authorization Architecture (Resource-Level Policy & Extras)

### Roles and Permissions
Three Campus Fair roles govern event and session operations:
- **`admin`**: Full access across all events and sessions (create, view published and unpublished, update/delete any event or session, publish/unpublish, upload posters).
- **`organizer`**: May create events (becoming the owner via `organizerId = req.user.id`), view published events and their own unpublished events, and update/delete/upload posters **only for events they own** (and sessions under those events).
- **`student`**: Read-only access to **published** events and their sessions. Write endpoints (`POST`, `PATCH`, `DELETE`, poster upload) are rejected with `403 Forbidden`.

### Ownership & 403 vs. 404 Privacy Rule
- **Ownership**: Stored on each event as `organizerId`, set exclusively from `req.user.id` on creation (never read from the request body). Sessions inherit ownership from their parent event (`session.eventId === event.id`).
- **Why students get `403` and other organizers get `404`**:
  - A signed-in `student` is stopped early by `RolesGuard` (`@Roles('ADMIN', 'ORGANIZER')`) with **`403 Forbidden`** because their role is never permitted to perform write actions.
  - An `organizer` who attempts to view an unpublished event or modify/delete/upload a poster for an event owned by another organizer receives **`404 Not Found`** (with the exact same message as a missing ID), preventing resource existence enumeration/harvesting.

### Where Each Check Lives
1. **Pipeline (`JwtAuthGuard`, `RolesGuard`, `ThrottlerGuard`, `RequestIdMiddleware`, `AllExceptionsFilter`, `RequestTimeInterceptor`)**: Verifies JWTs, enforces rate limits (`100/60s` global, `5/60s` login, `30/60s` writes, `10/60s` uploads), and performs coarse role gating before DTO validation or service lookups.
2. **`EventPolicy` (`src/common/policies/event.policy.ts`)**: Pure, side-effect-free decision methods `canManage(user, event)` and `canView(user, event)`.
3. **`EventOwnershipGuard` (`src/common/guards/event-ownership.guard.ts`)**: Route-level guard on `PATCH/DELETE /api/events/:id` that loads the event and throws `404` if missing or denied by `EventPolicy`.
4. **`EventsService` (`src/events/events.service.ts`)**: Re-applies `EventPolicy.canManage` / `canView` inside service methods (`update`, `updateSession`, `remove`, `setPoster`, `findOneForViewer`, `getPosterPath`) so non-HTTP callers cannot bypass ownership, verifies `session.eventId === event.id` before updating a session, cleans up orphan poster files, and notifies the organizer via `MailService.sendEventUpdated()` when an admin edits their event.

### Running the Tests
```bash
# Unit tests (including EventPolicy, EventOwnershipGuard, EventsService, MailService, Tasks, Uploads)
npm test

# Campus Fair authorization e2e suite (covers all event, session, poster, mail, and throttle checks)
npx vitest run --config ./vitest.config.e2e.ts test/campus-fair-authz.e2e-spec.ts

# Task Manager e2e suite
npx vitest run --config ./vitest.config.e2e.ts test/task-manager.e2e-spec.ts

# Build and lint
npm run build
npm run lint
```



