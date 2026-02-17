# Microservice Split

Monolith broken into bounded services with explicit contracts and no shared databases.

## Services

| Service | Port | Database | Responsibility |
|---------|------|----------|----------------|
| Auth Service | 3001 | auth_db (5432) | Identity, tokens |
| Core Service | 3002 | core_db (5433) | Orders, business logic |

## Quick Start

```bash
# Start infrastructure
docker-compose up -d auth-postgres core-postgres redis

# Auth Service
cd services/auth-service
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run start:dev

# Core Service (new terminal)
cd services/core-service
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

## Example Flow

```bash
# 1. Register
curl -X POST http://localhost:3001/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password123"}'
# → { "accessToken": "eyJ...", "userId": "..." }

# 2. Create Order (with token)
curl -X POST http://localhost:3002/orders \
  -H "Authorization: Bearer eyJ..." \
  -H "Content-Type: application/json" \
  -d '{"amount":99.99,"currency":"USD"}'
# → { "id": "...", "status": "pending" }
```

## Testing

```bash
# Auth Service
cd services/auth-service && npm test

# Core Service
cd services/core-service && npm test
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for service contracts and diagrams.

## Key Design Decisions

- **No shared DB** — each service owns its data completely
- **Core never decodes tokens** — delegates to Auth `/validate`
- **Auth down → 503** — core degrades gracefully, never silently
- **Separate Docker containers** — independent startup and scaling
