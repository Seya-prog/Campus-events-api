# API Security & Authorization Standard

This document defines the architectural decisions, authorization policies, and security conventions governing the application API, established in **Module 4 · Day 62 (Authorization & Protected Routes)**.

---

## 1. 403 Forbidden vs. 404 Not Found Decision

### The Core Problem: Resource Existence Harvesting
If an API returns `403 Forbidden` when a user attempts to access another user's private resource (e.g., `GET /api/orders/4821`), but returns `404 Not Found` when requesting an ID that does not exist (`GET /api/orders/9999`), an attacker can easily run an automated scanner over numerical IDs:
- Response `404`: Order ID does not exist.
- Response `403`: Order ID **exists** in the database and belongs to someone else.

By exploiting this distinction, an adversary can map all active accounts, order volumes, customer numbers, and internal business metrics without ever gaining authorization (**Resource Enumeration / Harvesting Attack**).

### The Standard Rule
> **Return `404 Not Found` when a caller has no right to know whether a resource exists.**  
> **Return `403 Forbidden` only when the resource's existence is non-confidential, but the caller lacks the required role or permission for that specific action.**

| Scenario | HTTP Response | Reason & Information Leaked |
|---|:---:|---|
| Customer reads their own order | `200 OK` | Authorized access. |
| Customer requests another customer's private order | **`404 Not Found`** | Protects existence privacy; prevents ID harvesting. |
| Non-staff user tries to cancel another customer's order | **`404 Not Found`** | Callers without ownership cannot learn if the order exists. |
| Non-staff user requests an administrative staff route | **`403 Forbidden`** | Route/resource existence is public knowledge; caller lacks the `staff` role. |
| Customer tries to access `/api/orders/:id/status` | **`403 Forbidden`** | Role guard rejects non-courier/staff roles early before resource inspection. |
| Nonexistent resource requested by any user | **`404 Not Found`** | Resource truly does not exist. |

### Operational Practice (Audit Logging)
While the API safely returns `404 Not Found` to the external client, the backend internally logs the actual security event for intrusion detection:
```
[SecurityAudit] [WARN] User 12 (almaz@example.et) attempted unauthorized access to Order 4821 owned by User 15. Returned 404 to caller.
```

---

## 2. Guard vs. Service Responsibility (Defense in Depth)

Security and business invariants must be layered across two distinct architectural boundaries:

```
HTTP Request ──► JwtAuthGuard ──► RolesGuard ──► OrderPolicyGuard ──► Controller ──► OrdersService (Business Invariants)
```

| Responsibility | Guard Layer | Service Layer |
|---|---|---|
| **Execution Point** | Runs *before* pipes, parameter transformation, and route handler. | Runs *inside* core domain business logic. |
| **Primary Question** | *"May this caller access this resource?"* | *"Is this business operation valid right now?"* |
| **Scope** | Early refusal on HTTP transport routes. | Universal enforcement across HTTP, CLI, WebSockets, and background workers. |
| **Example** | `OrderPolicyGuard` rejects stranger access with `404`. | `OrdersService.cancel()` rejects cancellation of a `DELIVERED` order with `409 Conflict`. |

---

## 3. Addis Eats Authorization Matrix

| Action | HTTP Endpoint | Customer | Courier | Restaurant | Staff | Notes |
|---|---|:---:|:---:|:---:|:---:|---|
| **List Orders** | `GET /api/orders` | Own orders only | Assigned only | Restaurant only | **All** | Filtered in service by `req.user`. |
| **Create Order** | `POST /api/orders` | **Allowed** | Refused (403) | Refused (403) | Refused (403) | Requires `@Roles('customer')`. |
| **Read Order** | `GET /api/orders/:id` | If Owner (else 404) | If Assigned (else 404) | If Menu Owner (else 404) | **All** | Protected by `OrderPolicy.can('read')`. |
| **Cancel Order** | `DELETE /api/orders/:id` | If Owner & `PENDING` | Refused (404) | Refused (404) | **All** | Protected by `OrderPolicy.can('cancel')`. `DELIVERED` -> 409. |
| **Update Status**| `PATCH /api/orders/:id/status` | Refused (403) | If Assigned & `PREPARING` or `ON_THE_WAY` | Refused (403) | **All** | Requires `@Roles('courier', 'staff')` + `OrderPolicy`. |

---

## 4. OAuth 2.0 vs. OpenID Connect (OIDC)

### Core Distinction
- **OAuth 2.0 is an Authorization / Delegation Framework**: It answers *"May this client application access this resource on behalf of the user?"* It issues an **Access Token** with specific scopes. It does not provide user identity.
- **OpenID Connect (OIDC) is an Authentication / Identity Layer**: Built on top of OAuth 2.0, it answers *"Who is this person?"* It issues an **ID Token** (a signed JWT containing identity claims) alongside the access token.

### The 6-Step Authorization Code Flow with PKCE
```mermaid
sequenceDiagram
    autonumber
    actor User as Resource Owner (Almaz)
    participant Client as Addis Eats Client App
    participant AuthServer as Authorization Server (Google / IdP)
    participant ResourceServer as Resource Server / Backend API

    User->>Client: Clicks "Sign in with Google"
    Client->>AuthServer: 1. Redirect with client_id, redirect_uri, scope, state, code_challenge (PKCE)
    AuthServer->>User: 2. Authenticates user & presents consent screen
    User->>AuthServer: Approves requested scopes
    AuthServer->>Client: 3. Redirects to redirect_uri with short-lived authorization code & state
    Client->>Client: 4. Verifies state parameter (prevents CSRF)
    Client->>AuthServer: 5. Back-channel POST /token with code + code_verifier
    AuthServer-->>Client: Returns ID Token (OIDC) & Access Token (OAuth)
    Client->>ResourceServer: 6. Finds/creates local user and issues internal API access & refresh tokens
```

### Key Security Safeguards
1. **`state` Parameter**: Cryptographic nonce binding the authorization request to the callback, preventing Cross-Site Request Forgery (CSRF).
2. **PKCE (Proof Key for Code Exchange)**: Dynamically binds the authorization code to the specific client session using a SHA-256 code challenge and code verifier, preventing code-interception attacks on public/mobile clients.
3. **Internal Token Minting**: The external identity provider's token is never used as our backend session token. Our backend verifies the provider's ID token claims (`sub`, `email`, `aud`, `iss`), synchronizes or provisions the internal database user, and issues internal, short-lived JWT tokens containing Addis Eats roles and lifecycle controls.
