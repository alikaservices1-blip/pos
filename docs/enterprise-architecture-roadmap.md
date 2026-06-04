# POS Enterprise Architecture Roadmap

This document records the current technical audit and the recommended incremental architecture upgrade path for the POS monorepo. The goal is not a rewrite. The goal is to evolve the existing working app into a maintainable, scalable, production-ready architecture.

## Current Structure

```txt
apps/
  backend/
    prisma/
      schema.prisma
      migrations/
      seed.ts
    src/
      application/services/
      infrastructure/repositories/
      interfaces/http/
        controllers/
        middlewares/
        routes/
        validators/
        utils/
      shared/
      app.ts
      server.ts

  frontend/
    src/
      components/
        layout/
        pos/
        ui/
      hooks/
      pages/
      routes/
      services/
      stores/
      lib/
```

The current backend has the beginning of clean architecture, but only products use a repository. Dashboard, inventory, master data, auth, and transactions still access Prisma directly from services or controllers.

The current frontend is functional and has reusable UI primitives, but most business features are still page-oriented rather than feature-oriented.

## Technical Debt Report

### Scalability Issues

- Backend is split by technical layer instead of feature boundary. As modules grow, files such as `controllers/`, `routes/`, and `validators/` become crowded.
- Several controllers directly query Prisma, which makes business logic hard to test and reuse.
- Prisma schema, generated client, seed, and database ownership live inside `apps/backend`, so future workers, scripts, or services cannot reuse database infrastructure cleanly.
- Frontend state is stored mostly in Zustand and localStorage. Server state such as product lists, transactions, reports, and dashboards should use a server-cache layer later.
- Dashboard and reporting queries are synchronous request-time aggregations. This will become slow with large transaction tables.
- Docker Compose uses production-like settings but hardcoded secrets and no separate dev/prod compose files.

### Bad Practices

- Access and refresh tokens are persisted in localStorage. This increases exposure to XSS. Prefer httpOnly secure refresh cookie and in-memory access token.
- `MasterController` uses a dynamic `any` model selector. This is concise but weakens type safety and makes authorization/validation per master entity harder.
- Uploads are stored on local disk. This is fine for local development, but production should use object storage or mounted durable storage with validation.
- Backend starts migrations inside the app container command. Production should run migrations as a separate deployment step/job.
- `multer@1.x` has a deprecation warning. Plan migration to Multer 2 or another upload strategy.
- `bcryptjs` is pure JS. It works, but `argon2` or native `bcrypt` is stronger for production performance/security posture.

### Duplicated Code

- Pagination, response shape, and filtering conventions are not consistently applied across all modules.
- Product/search/filter types are repeated between frontend pages/hooks instead of shared API DTOs.
- Frontend API error handling is repeated implicitly through `try/catch` and toast calls.
- Backend controller patterns are repeated but not generated or standardized through a module template.

### Performance Bottlenecks

- `DashboardController.summary` fetches top product groups, then performs a second product query and maps using repeated `find`, which is acceptable now but should become a map lookup or SQL aggregation for scale.
- Sales chart loads transactions then groups in Node. Prefer database-level aggregation for large data.
- Authentication middleware fetches full user role/permissions on every request. Add short-lived permission claims or cache permission lookups with invalidation.
- Frontend bundle has a large Vite chunk warning due to non-lazy routes and Recharts in the main bundle.
- POS product cache currently loads up to 100 products. Enterprise POS may need indexed search, barcode endpoint, or local IndexedDB for large catalogs.

### Security Vulnerabilities / Risks

- Compose contains default database credentials and JWT secrets.
- CORS accepts a single configured origin but currently defaults to local dev. Production should use strict origin list parsing.
- No CSRF strategy if moving refresh token to cookie.
- No account lockout, login throttling by identity, session device tracking, or refresh-token family revocation.
- File upload validation is incomplete: file type, size, malware scanning, and storage path hardening should be added.
- No request ID/correlation ID propagation in responses/logs.
- No idempotency key for checkout. Double submit can create duplicate sales.
- No explicit stock race protection beyond Prisma transaction. Concurrent checkout needs stock availability checks inside the transaction.

### Missing Enterprise Features

- Branch/outlet scoped authorization and data access policies.
- Register/session model for cashier shifts.
- Cash drawer open/close, cash in/out, expected cash, variance.
- Refund/void approval workflow.
- Price history and promotion engine.
- Stock opname workflow and transfer approval.
- Audit trail coverage for all write actions.
- OpenAPI contract and API client generation.
- Centralized observability: metrics, tracing, structured logs, error tracking.
- Backup/restore procedures and migration rollback policy.
- CI pipeline with lint, typecheck, test, build, Docker build, migration check.

### Missing Error Handling

- Async controllers rely on Express 5-style promise behavior, but the app uses Express 4. Add an `asyncHandler` wrapper or upgrade intentionally.
- Prisma errors are not translated into domain errors. Unique constraint, foreign key, not found, and transaction conflicts should return stable API error codes.
- Frontend API errors are not normalized into a single error shape.
- Offline POS checkout saves locally after any checkout failure. It should distinguish network/API unreachable from validation/payment/business failures.
- No global frontend error boundary.

### Missing Validations

- Master data create/update routes do not have entity-specific Zod schemas.
- Inventory movement route needs validation for product/outlet/type/quantity and business rules.
- Dashboard/report query params need date range validation and max range limits.
- Product file upload needs MIME/type/size validation.
- Checkout should validate payment coverage, stock availability, discount bounds, outlet scope, and idempotency.
- Frontend form validation is uneven; some inputs rely on HTML required/number only.

### State Management Optimization

- Zustand is good for UI/client state: auth shell, cart, theme, sidebar.
- Server state should be moved to TanStack Query or equivalent: product lists, dashboard summary, transactions, reports, master data.
- Cart store currently persists full cart and held transactions in localStorage. For production, use IndexedDB with schema versioning and expiry cleanup.
- Auth store should not persist refresh tokens in localStorage.
- Use selectors to reduce re-renders in high-frequency POS cart interactions.

## Recommended Folder Structure

Incremental target:

```txt
apps/
  backend/
    src/
      app.ts
      server.ts
      config/
        env.ts
        cors.ts
        security.ts
      common/
        errors/
        http/
        middleware/
        observability/
        utils/
      modules/
        auth/
          auth.controller.ts
          auth.routes.ts
          auth.service.ts
          auth.repository.ts
          auth.schema.ts
          auth.types.ts
        products/
          product.controller.ts
          product.routes.ts
          product.service.ts
          product.repository.ts
          product.schema.ts
          product.mapper.ts
        inventory/
        transactions/
        reports/
        dashboard/
        master-data/
        users/
        roles/

  frontend/
    src/
      app/
        router.tsx
        providers.tsx
        layouts/
      components/
        ui/
        common/
        data-table/
      features/
        auth/
          pages/
          api/
          stores/
          schemas/
        dashboard/
        pos/
          components/
          hooks/
          services/
          stores/
          types/
        products/
        inventory/
        transactions/
        reports/
        settings/
      lib/
        api-client.ts
        errors.ts
        money.ts
        date.ts

packages/
  database/
    prisma/
    src/client.ts
  types/
  validation/
  config/
```

Do not move everything at once. Move one backend module and one frontend feature at a time.

## Refactor Rules

- A route imports only controller and middleware.
- A controller handles request/response only.
- A service owns business rules and transactions.
- A repository owns persistence and Prisma details.
- Zod schemas live with each feature.
- Shared DTOs/types are generated or exported from a shared package.
- Frontend features own their page, hooks, API calls, schemas, and local components.
- Generic UI remains in `components/ui`; business components live in `features/*/components`.

## Implementation Roadmap

### Phase 1: Stabilize Foundation

- Add `common/middleware/async-handler.ts`.
- Add standardized API response and error format.
- Add Prisma error mapper.
- Add request ID middleware and expose `x-request-id`.
- Add frontend global error boundary.
- Add Docker `.dockerignore`.
- Split `docker-compose.yml` into local and production variants.

### Phase 2: Modularize Backend

- Move product files into `modules/products`.
- Move transaction files into `modules/transactions`.
- Move auth files into `modules/auth`.
- Create repositories for auth, transaction, inventory, dashboard, master data.
- Remove direct Prisma access from controllers.
- Replace `MasterController` dynamic `any` with typed module services or a generic typed factory.

### Phase 3: Improve Auth/Security

- Store refresh token in httpOnly secure cookie.
- Keep access token in memory.
- Add refresh token table with token family, device, IP, expiry, revokedAt.
- Add login throttling and account lockout policy.
- Add permission cache or claims with explicit invalidation.
- Add CSRF protection if cookie auth is enabled.

### Phase 4: Transaction Reliability

- Add idempotency key to checkout.
- Check stock inside the DB transaction before decrement.
- Add register session/cash drawer models.
- Add void/refund workflow with approval permission.
- Add offline transaction replay validation.

### Phase 5: Frontend Feature Architecture

- Move POS files into `features/pos`.
- Move products into `features/products`.
- Move dashboard into `features/dashboard`.
- Add TanStack Query for server state.
- Add lazy-loaded routes to reduce bundle size.
- Normalize API errors and toast handling.

### Phase 6: Database and Reporting

- Move Prisma into `packages/database`.
- Add missing indexes:
  - `Transaction(outletId, createdAt)`
  - `Transaction(status, createdAt)`
  - `TransactionItem(productId)`
  - `StockMovement(productId, outletId, createdAt)`
  - `Product(sku, barcode, isActive)`
- Move dashboard aggregations to database-level grouped queries or materialized summary tables.
- Add backup and restore scripts.

### Phase 7: Enterprise Delivery

- Add OpenAPI spec.
- Add generated API client.
- Add unit and integration tests.
- Add Playwright smoke tests for login/POS checkout.
- Add CI pipeline.
- Add observability and error tracking.

## Production Checklist

### Backend

- [ ] No controller directly accesses Prisma.
- [ ] All write endpoints have Zod validation.
- [ ] All errors return stable `code`, `message`, and optional `details`.
- [ ] Prisma known errors are mapped.
- [ ] Auth uses httpOnly refresh cookies or secure session storage.
- [ ] Checkout is idempotent.
- [ ] Stock is checked within transaction boundaries.
- [ ] File uploads validate MIME, extension, size, and destination.
- [ ] Request ID is logged and returned.
- [ ] Health endpoint includes app and database readiness.

### Frontend

- [ ] Routes are lazy-loaded.
- [ ] Server state uses query cache.
- [ ] Zustand only stores client/UI state.
- [ ] API errors are normalized.
- [ ] Global error boundary exists.
- [ ] POS offline cache uses IndexedDB for durable large data.
- [ ] Forms use schema-based validation.
- [ ] Tables support loading, empty, pagination, sorting, and filters.

### Database

- [ ] Production migrations run as separate job.
- [ ] Default credentials are removed.
- [ ] Backup/restore is documented and tested.
- [ ] Critical query indexes are present.
- [ ] Audit log covers sensitive writes.
- [ ] Soft delete strategy is consistent.

### Docker/Deployment

- [ ] Docker images run as non-root where possible.
- [ ] Compose secrets are externalized.
- [ ] `.dockerignore` excludes `node_modules`, `dist`, logs, env files.
- [ ] Production frontend has SPA fallback nginx config.
- [ ] Backend has graceful shutdown.
- [ ] App exposes readiness/liveness endpoints.

## Immediate Next Steps

1. Add async error handling and standardized API errors.
2. Refactor `transactions` into a feature module with repository/service/controller boundaries.
3. Add checkout idempotency and stock validation.
4. Move POS frontend into `features/pos`.
5. Add route lazy loading to reduce bundle size.
6. Replace localStorage refresh token persistence.
