# Hono + Awilix + Better Auth template

A production-oriented Bun/TypeScript API template with Hono, PostgreSQL, Drizzle, Better Auth, and explicit dependency injection through Awilix.

## What is included

- Strict TypeScript and Bun
- Hono HTTP delivery with security headers, request IDs, CORS, and centralized errors
- Better Auth email/password registration and its standard `/api/auth/*` routes
- PostgreSQL schema and committed Drizzle migrations
- OpenAPI-first contract with generated TypeScript types and Zod runtime validators
- Lightweight hexagonal boundaries: domain, application, infrastructure, web, composition root
- Unit, HTTP, repository/auth integration, and contract-generation checks
- Biome formatting/linting, oxlint, Docker, CI, and Dependabot
- Graceful shutdown and redacted structured logging

## Quick start

```sh
cp .env.example .env
openssl rand -base64 32
# Put that value in BETTER_AUTH_SECRET.
docker compose up -d --wait
bun install
bun run db:migrate
bun run dev
```

Register through the application endpoint:

```sh
curl -i http://localhost:3000/v1/registrations \
  -H 'content-type: application/json' \
  -d '{"email":"user@example.com","name":"Example User","password":"a-long-secure-password"}'
```

Better Auth remains mounted at `/api/auth/*`, so its sign-in, sign-out, session, password-reset, and future plugin endpoints are available without duplicating auth internals. The custom registration endpoint is intentional: it provides an application seam for adding invitations, provisioning, audit events, or authorization setup later.

## Commands

```sh
bun run check              # format, lint, typecheck, unit/HTTP tests
bun run test:integration   # requires configured, migrated PostgreSQL
bun run openapi:generate   # regenerate transport types and validators
bun run openapi:check      # fail if generated artifacts are stale
bun run db:generate        # create a migration after schema changes
bun run db:migrate         # apply committed migrations
bun run build              # produce a Bun bundle in dist/
```

If port 5432 is occupied, use `POSTGRES_PORT=5433 docker compose up -d --wait` and update `DATABASE_URL` accordingly.

## Architecture

```text
src/
  domain/          framework-free domain models
  application/     use cases and ports
  infrastructure/  Better Auth, Drizzle/Postgres, logging, configuration
  web/             Hono routes and generated transport code
  bootstrap/       the only Awilix composition root
```

Awilix never appears outside `src/bootstrap`. Business classes receive explicit constructor dependencies and unit tests instantiate them directly. Registrations are explicit, and singleton lifetimes are limited to stateless services/adapters backed by singleton infrastructure.

## OpenAPI workflow

1. Change `openapi/openapi.yaml`.
2. Run `bun run openapi:generate`.
3. Review generated changes under `src/web/generated/`.
4. Implement the handler and tests.

Generated files are committed but never edited by hand. Transport types do not enter the domain layer.

## Production checklist

- Generate a unique `BETTER_AUTH_SECRET` of at least 32 high-entropy characters.
- Set `BETTER_AUTH_URL` to the public HTTPS origin and list exact frontend origins in `TRUSTED_ORIGINS`.
- Run `bun run db:migrate` as a release step before starting the new application version.
- Put the service behind TLS and gateway-level rate limiting. Better Auth rate-limits its own endpoints; rate-limit custom public endpoints at the edge.
- Configure database backups, connection limits, log collection, alerting, and secret management for your platform.
- Add an email provider and require email verification when the product is ready to send transactional email.
- Replace the app name and package metadata after copying the template.

## Design notes

Better Auth owns credential hashing, sessions, accounts, and verification records. The application owns registration orchestration and its `UserRepository` port. This avoids inventing an insecure parallel auth model while preserving a clean seam around the external auth engine.

PostgreSQL is the default because this template is meant to reach production without a database migration. Fakes cover application behavior; the integration suite verifies the actual migration, Drizzle repository, Better Auth adapter, password hashing, and duplicate handling.
