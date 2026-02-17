# Architecture

## Network Diagram

```
                         ┌─────────────────────────────────┐
                         │         Docker Network           │
                         │                                  │
  Client                 │  ┌────────────┐  HTTP :3001     │
  ──────── POST /login ──┼──► Auth       ├──────────────┐  │
           GET /orders   │  │ Service    │              │  │
                         │  │ :3001      ◄──── /validate │  │
                         │  └─────┬──────┘              │  │
                         │        │                     │  │
                         │        ▼                     │  │
                         │  ┌─────────────┐             │  │
                         │  │ Auth        │             │  │
                         │  │ PostgreSQL  │             │  │
                         │  │ :5432       │             │  │
                         │  └─────────────┘             │  │
                         │                              │  │
                         │  ┌────────────┐              │  │
  Client ── GET /orders ─┼──► Core       ◄─────────────-┘  │
                         │  │ Service    │                  │
                         │  │ :3002      │                  │
                         │  └─────┬──────┘                  │
                         │        │                         │
                         │        ▼                         │
                         │  ┌─────────────┐                 │
                         │  │ Core        │                 │
                         │  │ PostgreSQL  │                 │
                         │  │ :5433       │                 │
                         │  └─────────────┘                 │
                         └─────────────────────────────────┘
```

## Service Contracts

### Auth Service (port 3001)

**POST /register**
```
Request:  { email, password }
Response: { accessToken, userId, email }
```

**POST /login**
```
Request:  { email, password }
Response: { accessToken, userId, email }
```

**GET /validate** *(called by Core Service)*
```
Request:  Authorization: Bearer <token>
Response: { valid, userId, email }
```

### Core Service (port 3002)

**POST /orders** *(requires Bearer token)*
```
Request:  Authorization: Bearer <token>
          { amount, currency }
Response: { id, userId, amount, currency, status, createdAt }
```

**GET /orders** *(requires Bearer token)*
```
Request:  Authorization: Bearer <token>
Response: [{ id, userId, amount, currency, status, createdAt }]
```

## Request Flow: Create Order

```
1. Client → POST /orders (with token)
   Core Service receives request

2. Core → GET /validate (with token)
   Auth Service verifies token
   Returns: { valid: true, userId, email }

3. Core creates order in Core DB (not Auth DB)

4. Core returns order to Client
```

## Boundary Rules

| Rule | Auth Service | Core Service |
|------|-------------|--------------|
| Owns user passwords | ✓ | ✗ |
| Issues tokens | ✓ | ✗ |
| Decodes tokens | ✓ | ✗ |
| Creates orders | ✗ | ✓ |
| Accesses Auth DB | ✓ | ✗ |
| Accesses Core DB | ✗ | ✓ |

**Core Service never:**
- Reads Auth database
- Decodes JWT directly
- Shares secrets with Auth

## Failure Scenario: Auth Down

```
Client → POST /orders (with token)
Core Service → GET /validate  → Connection refused ✗

Core Service catches error:
  throw new ServiceUnavailableException('Auth service unavailable')

Client receives:
  503 Service Unavailable

Result: Core service degrades gracefully
        No orders created
        No silent failures
        Client knows to retry later
```

## Starting Services

```bash
# Infrastructure
docker-compose up -d auth-postgres core-postgres redis

# Auth Service
cd services/auth-service
npm install && npm run prisma:migrate && npm run start:dev

# Core Service (separate terminal)
cd services/core-service
npm install && npm run prisma:migrate && npm run start:dev
```

## Swagger Docs

- Auth Service: http://localhost:3001/api
- Core Service: http://localhost:3002/api
