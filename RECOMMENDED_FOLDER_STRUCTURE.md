# Recommended Enterprise Folder Structure

**Current Structure**: Good foundation with clean architecture  
**Recommended Structure**: Enhanced for scale with feature-based organization and enterprise patterns

---

## Backend Structure Transformation

### Current Structure
```
apps/backend/src/
├── app.ts
├── server.ts
├── application/services/
├── infrastructure/repositories/
├── interfaces/http/
│   ├── controllers/
│   ├── middlewares/
│   ├── routes/
│   ├── validators/
│   └── utils/
└── shared/
```

### Recommended Enterprise Structure

```
apps/backend/
├── src/
│   ├── core/                           # New: Core business logic
│   │   ├── entities/                   # Domain entities
│   │   │   ├── product.entity.ts
│   │   │   ├── transaction.entity.ts
│   │   │   ├── user.entity.ts
│   │   │   └── inventory.entity.ts
│   │   │
│   │   ├── enums/                      # Enums and constants
│   │   │   ├── transaction-status.ts
│   │   │   ├── product-status.ts
│   │   │   └── user-roles.ts
│   │   │
│   │   └── errors/                     # Custom error classes
│   │       ├── app.error.ts
│   │       ├── validation.error.ts
│   │       ├── not-found.error.ts
│   │       └── conflict.error.ts
│   │
│   ├── features/                       # New: Feature-based organization
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.repository.ts
│   │   │   ├── auth.middleware.ts
│   │   │   ├── auth.validator.ts
│   │   │   ├── auth.routes.ts
│   │   │   └── types/
│   │   │       ├── auth.types.ts
│   │   │       └── auth-context.ts
│   │   │
│   │   ├── products/
│   │   │   ├── product.controller.ts
│   │   │   ├── product.service.ts
│   │   │   ├── product.repository.ts
│   │   │   ├── product.validator.ts
│   │   │   ├── product.routes.ts
│   │   │   ├── dto/
│   │   │   │   ├── create-product.dto.ts
│   │   │   │   ├── update-product.dto.ts
│   │   │   │   └── product-response.dto.ts
│   │   │   └── types/
│   │   │       └── product.types.ts
│   │   │
│   │   ├── inventory/
│   │   │   ├── inventory.controller.ts
│   │   │   ├── inventory.service.ts
│   │   │   ├── inventory.repository.ts
│   │   │   ├── inventory.validator.ts
│   │   │   ├── inventory.routes.ts
│   │   │   ├── dto/
│   │   │   │   └── inventory-movement.dto.ts
│   │   │   └── types/
│   │   │       └── inventory.types.ts
│   │   │
│   │   ├── transactions/
│   │   │   ├── transaction.controller.ts
│   │   │   ├── transaction.service.ts
│   │   │   ├── transaction.repository.ts
│   │   │   ├── transaction.validator.ts
│   │   │   ├── transaction.routes.ts
│   │   │   ├── checkout/
│   │   │   │   ├── checkout.service.ts
│   │   │   │   ├── checkout.validator.ts
│   │   │   │   └── checkout.dto.ts
│   │   │   ├── refund/
│   │   │   │   ├── refund.service.ts
│   │   │   │   └── refund.validator.ts
│   │   │   ├── dto/
│   │   │   │   ├── transaction-response.dto.ts
│   │   │   │   └── transaction-list.dto.ts
│   │   │   └── types/
│   │   │       └── transaction.types.ts
│   │   │
│   │   ├── users/
│   │   │   ├── user.controller.ts
│   │   │   ├── user.service.ts
│   │   │   ├── user.repository.ts
│   │   │   ├── user.validator.ts
│   │   │   ├── user.routes.ts
│   │   │   └── dto/
│   │   │       └── user-response.dto.ts
│   │   │
│   │   ├── reports/
│   │   │   ├── report.controller.ts
│   │   │   ├── report.service.ts
│   │   │   ├── report.routes.ts
│   │   │   ├── sales-report/
│   │   │   │   └── sales-report.service.ts
│   │   │   ├── inventory-report/
│   │   │   │   └── inventory-report.service.ts
│   │   │   └── dto/
│   │   │       └── report-response.dto.ts
│   │   │
│   │   ├── dashboard/
│   │   │   ├── dashboard.controller.ts
│   │   │   ├── dashboard.service.ts
│   │   │   ├── dashboard.routes.ts
│   │   │   └── dto/
│   │   │       └── dashboard-summary.dto.ts
│   │   │
│   │   └── [other-features]/
│   │
│   ├── infrastructure/                 # Data access & external services
│   │   ├── persistence/
│   │   │   ├── prisma/
│   │   │   │   ├── prisma.service.ts
│   │   │   │   └── schema.prisma
│   │   │   └── repositories/
│   │   │       ├── base.repository.ts  # New: Base repository
│   │   │       ├── product.repository.ts
│   │   │       ├── transaction.repository.ts
│   │   │       └── [other].repository.ts
│   │   │
│   │   ├── cache/                      # New: Caching layer
│   │   │   ├── redis.service.ts
│   │   │   ├── cache.decorator.ts
│   │   │   └── cache-keys.ts
│   │   │
│   │   ├── queue/                      # New: Background jobs
│   │   │   ├── bull.service.ts
│   │   │   ├── processors/
│   │   │   │   ├── image-processing.processor.ts
│   │   │   │   └── email.processor.ts
│   │   │   └── jobs/
│   │   │       ├── resize-image.job.ts
│   │   │       └── send-email.job.ts
│   │   │
│   │   ├── mail/                       # New: Email service
│   │   │   ├── mail.service.ts
│   │   │   └── templates/
│   │   │       ├── receipt.hbs
│   │   │       └── refund-notification.hbs
│   │   │
│   │   ├── storage/                    # New: File storage
│   │   │   ├── storage.service.ts
│   │   │   ├── s3.storage.ts
│   │   │   └── local.storage.ts
│   │   │
│   │   └── external-apis/              # New: External integrations
│   │       ├── payment-gateway/
│   │       │   ├── payment.service.ts
│   │       │   └── stripe.provider.ts
│   │       └── sms/
│   │           └── sms.service.ts
│   │
│   ├── interfaces/                     # HTTP layer
│   │   ├── http/
│   │   │   ├── api-routes.ts           # New: Central router
│   │   │   ├── middlewares/
│   │   │   │   ├── auth.middleware.ts
│   │   │   │   ├── error.middleware.ts
│   │   │   │   ├── validation.middleware.ts
│   │   │   │   ├── rate-limit.middleware.ts
│   │   │   │   ├── csrf.middleware.ts
│   │   │   │   ├── audit.middleware.ts
│   │   │   │   ├── tenant.middleware.ts  # New: Tenant isolation
│   │   │   │   ├── request-id.middleware.ts  # New: Request tracking
│   │   │   │   ├── compression.middleware.ts  # New: Response compression
│   │   │   │   └── logging.middleware.ts  # New: Structured logging
│   │   │   │
│   │   │   ├── filters/                 # New: HTTP filters
│   │   │   │   ├── exception.filter.ts
│   │   │   │   └── validation.filter.ts
│   │   │   │
│   │   │   └── utils/
│   │   │       ├── response.builder.ts  # New: Response normalization
│   │   │       ├── pagination.ts        # New: Pagination helpers
│   │   │       └── error-handling.ts
│   │   │
│   │   └── socket/                     # New: WebSocket layer
│   │       ├── socket.gateway.ts
│   │       ├── socket.service.ts
│   │       ├── events/
│   │       │   ├── transaction.events.ts
│   │       │   └── inventory.events.ts
│   │       └── namespaces/
│   │           ├── transactions.namespace.ts
│   │           └── inventory.namespace.ts
│   │
│   ├── common/                         # New: Shared utilities
│   │   ├── decorators/
│   │   │   ├── auth-required.decorator.ts
│   │   │   ├── validate.decorator.ts
│   │   │   ├── cache.decorator.ts
│   │   │   └── rate-limit.decorator.ts
│   │   │
│   │   ├── guards/                     # New: Route guards
│   │   │   ├── auth.guard.ts
│   │   │   ├── tenant.guard.ts
│   │   │   └── permission.guard.ts
│   │   │
│   │   ├── pipes/                      # New: Request pipes
│   │   │   ├── parse-int.pipe.ts
│   │   │   ├── parse-uuid.pipe.ts
│   │   │   └── validation.pipe.ts
│   │   │
│   │   ├── interceptors/               # New: Response interceptors
│   │   │   ├── response.interceptor.ts
│   │   │   ├── logging.interceptor.ts
│   │   │   └── performance.interceptor.ts
│   │   │
│   │   ├── utils/
│   │   │   ├── logger.ts
│   │   │   ├── env-validator.ts
│   │   │   ├── pagination.ts
│   │   │   ├── date.utils.ts
│   │   │   └── crypto.ts
│   │   │
│   │   └── constants/
│   │       ├── error-codes.ts
│   │       ├── messages.ts
│   │       └── validation.constants.ts
│   │
│   ├── config/                         # New: Configuration
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── cache.config.ts
│   │   ├── queue.config.ts
│   │   ├── jwt.config.ts
│   │   └── mail.config.ts
│   │
│   ├── shared/                         # Shared services (kept from original)
│   │   ├── env.ts
│   │   ├── errors.ts
│   │   ├── logger.ts
│   │   ├── prisma.ts
│   │   └── socket.ts
│   │
│   ├── app.ts
│   └── main.ts
│
├── test/                               # New: Test structure
│   ├── unit/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── products/
│   │   │   └── [features]/
│   │   └── common/
│   │
│   ├── integration/
│   │   ├── features/
│   │   │   ├── checkout.integration.test.ts
│   │   │   ├── inventory.integration.test.ts
│   │   │   └── [features]/
│   │   └── database.setup.ts
│   │
│   ├── e2e/
│   │   ├── auth.e2e.test.ts
│   │   ├── checkout.e2e.test.ts
│   │   └── [features]/
│   │
│   └── fixtures/
│       ├── users.fixture.ts
│       ├── products.fixture.ts
│       └── [domain]/
│
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   ├── seeders/
│   │   ├── user.seeder.ts
│   │   ├── product.seeder.ts
│   │   └── [domain].seeder.ts
│   └── migrations/
│
├── docker/
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   └── .dockerignore
│
├── scripts/
│   ├── generate-docs.ts
│   ├── validate-schema.ts
│   └── health-check.sh
│
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── DEPLOYMENT.md
│
├── .env.example
├── .eslintrc.json
├── .prettierrc.json
├── Dockerfile
├── package.json
├── tsconfig.json
└── README.md
```

---

## Frontend Structure Transformation

### Current Structure
```
apps/frontend/src/
├── components/
│   ├── auth/
│   ├── layout/
│   ├── pos/
│   └── ui/
├── hooks/
├── pages/
├── routes/
├── services/
├── stores/
└── lib/
```

### Recommended Enterprise Structure

```
apps/frontend/src/
├── app/                                # Application entry
│   ├── App.tsx
│   ├── App.styles.ts
│   └── App.test.tsx
│
├── features/                           # Feature-based organization (NEW)
│   ├── auth/
│   │   ├── components/
│   │   │   ├── login-form.tsx
│   │   │   ├── login-form.test.tsx
│   │   │   └── permission-guard.tsx
│   │   │
│   │   ├── hooks/
│   │   │   ├── use-auth.ts
│   │   │   └── use-login.ts
│   │   │
│   │   ├── stores/
│   │   │   ├── auth-store.ts
│   │   │   ├── auth-store.test.ts
│   │   │   └── auth.types.ts
│   │   │
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   └── auth.service.test.ts
│   │   │
│   │   ├── types/
│   │   │   └── auth.types.ts
│   │   │
│   │   └── pages/
│   │       ├── login-page.tsx
│   │       └── login-page.test.tsx
│   │
│   ├── products/
│   │   ├── components/
│   │   │   ├── product-list.tsx
│   │   │   ├── product-form.tsx
│   │   │   ├── product-card.tsx
│   │   │   └── [other]/
│   │   │
│   │   ├── hooks/
│   │   │   ├── use-products.ts
│   │   │   ├── use-product-form.ts
│   │   │   └── use-product-pagination.ts
│   │   │
│   │   ├── stores/
│   │   │   ├── product-filter-store.ts
│   │   │   └── product.types.ts
│   │   │
│   │   ├── services/
│   │   │   └── product.service.ts
│   │   │
│   │   ├── types/
│   │   │   ├── product.types.ts
│   │   │   └── product-response.types.ts
│   │   │
│   │   └── pages/
│   │       └── product-page.tsx
│   │
│   ├── pos/
│   │   ├── components/
│   │   │   ├── product-selector.tsx
│   │   │   ├── cart-panel.tsx
│   │   │   ├── cart-item.tsx
│   │   │   ├── payment-modal.tsx
│   │   │   ├── receipt.tsx
│   │   │   └── [other]/
│   │   │
│   │   ├── hooks/
│   │   │   ├── use-pos-products.ts
│   │   │   ├── use-cart.ts
│   │   │   ├── use-checkout.ts
│   │   │   └── use-keyboard-shortcuts.ts
│   │   │
│   │   ├── stores/
│   │   │   ├── cart-store.ts
│   │   │   ├── cart-store.test.ts
│   │   │   ├── checkout-store.ts      # NEW
│   │   │   ├── cart.types.ts
│   │   │   └── payment.types.ts
│   │   │
│   │   ├── services/
│   │   │   ├── transaction.service.ts
│   │   │   ├── checkout.service.ts    # NEW
│   │   │   └── payment.service.ts     # NEW
│   │   │
│   │   ├── types/
│   │   │   ├── cart.types.ts
│   │   │   ├── transaction.types.ts
│   │   │   └── payment.types.ts
│   │   │
│   │   ├── utils/
│   │   │   ├── cart-calculations.ts   # NEW
│   │   │   ├── discount-calculator.ts # NEW
│   │   │   └── tax-calculator.ts      # NEW
│   │   │
│   │   └── pages/
│   │       └── pos-page.tsx
│   │
│   ├── reports/
│   │   ├── components/
│   │   │   ├── sales-report.tsx
│   │   │   ├── inventory-report.tsx
│   │   │   └── [other]/
│   │   │
│   │   ├── hooks/
│   │   │   └── use-reports.ts
│   │   │
│   │   ├── services/
│   │   │   └── report.service.ts
│   │   │
│   │   ├── types/
│   │   │   └── report.types.ts
│   │   │
│   │   └── pages/
│   │       └── reports-page.tsx
│   │
│   ├── dashboard/
│   │   ├── components/
│   │   │   ├── sales-card.tsx
│   │   │   ├── inventory-card.tsx
│   │   │   └── [other]/
│   │   │
│   │   ├── hooks/
│   │   │   └── use-dashboard.ts
│   │   │
│   │   ├── stores/
│   │   │   └── dashboard-store.ts
│   │   │
│   │   ├── services/
│   │   │   └── dashboard.service.ts
│   │   │
│   │   ├── types/
│   │   │   └── dashboard.types.ts
│   │   │
│   │   └── pages/
│   │       └── dashboard-page.tsx
│   │
│   └── [other-features]/
│
├── shared/                             # Shared across features
│   ├── components/
│   │   ├── layout/
│   │   │   ├── app-layout.tsx
│   │   │   ├── sidebar.tsx
│   │   │   ├── header.tsx
│   │   │   └── [other]/
│   │   │
│   │   ├── ui/                         # Base UI components
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── modal.tsx
│   │   │   ├── table.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── error-boundary.tsx      # NEW
│   │   │   ├── loading-spinner.tsx     # NEW
│   │   │   └── [other]/
│   │   │
│   │   └── forms/                      # Form components
│   │       ├── form-field.tsx
│   │       ├── form-error.tsx
│   │       └── [other]/
│   │
│   ├── hooks/
│   │   ├── use-api.ts                  # NEW: Generic API hook
│   │   ├── use-form.ts                 # NEW: Form management
│   │   ├── use-pagination.ts           # NEW
│   │   ├── use-debounce.ts             # NEW
│   │   ├── use-notification.ts         # NEW: Toast/alert hook
│   │   ├── use-permissions.ts          # NEW: Permission checking
│   │   └── use-local-storage.ts        # NEW
│   │
│   ├── stores/
│   │   ├── ui-store.ts
│   │   ├── theme-store.ts
│   │   ├── error-store.ts              # NEW: Global error state
│   │   ├── notification-store.ts       # NEW: Toast notifications
│   │   └── loading-store.ts            # NEW: Global loading state
│   │
│   ├── services/
│   │   ├── api.ts
│   │   ├── api.types.ts                # NEW: API type definitions
│   │   ├── api-client.ts               # NEW: Axios instance
│   │   ├── auth-interceptor.ts         # NEW: Token refresh logic
│   │   ├── error-interceptor.ts        # NEW: Error handling
│   │   ├── socket.ts
│   │   └── storage.service.ts          # NEW: LocalStorage service
│   │
│   ├── types/
│   │   ├── api.types.ts                # API response types
│   │   ├── common.types.ts             # Shared types
│   │   └── [domain].types.ts
│   │
│   ├── utils/
│   │   ├── format.ts
│   │   ├── validation.ts
│   │   ├── date.ts
│   │   ├── currency.ts                 # NEW: Decimal currency handling
│   │   ├── error-handler.ts            # NEW: Error parsing
│   │   └── api-error.ts                # NEW: API error type guard
│   │
│   ├── constants/
│   │   ├── api.constants.ts            # NEW: API URLs, timeouts
│   │   ├── validation.constants.ts
│   │   ├── messages.ts
│   │   └── routes.ts
│   │
│   └── styles/
│       ├── variables.css
│       ├── globals.css
│       └── animations.css
│
├── pages/                              # Deprecated: migrate to features/
│   └── [OLD]
│
├── routes/
│   ├── router.tsx
│   ├── protected-route.tsx
│   ├── route-paths.ts                  # NEW: Centralized route paths
│   └── route-guards.ts                 # NEW: Route guard logic
│
├── lib/
│   ├── utils.ts
│   └── [other]/
│
├── test/                               # NEW: Test structure
│   ├── unit/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── pos/
│   │   │   └── [features]/
│   │   │
│   │   └── shared/
│   │       ├── hooks/
│   │       ├── utils/
│   │       └── stores/
│   │
│   ├── integration/
│   │   ├── features/
│   │   └── api/
│   │
│   ├── e2e/
│   │   ├── auth.e2e.test.ts
│   │   ├── checkout.e2e.test.ts
│   │   └── [features]/
│   │
│   └── mocks/
│       ├── handlers.ts
│       ├── server.ts
│       └── data/
│
├── index.css
├── main.tsx
├── vite-env.d.ts
├── .env.example
├── .eslintrc.json
├── .prettierrc.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Key Architectural Changes

### 1. Feature-Based Organization
**Before**: Files grouped by type (components, hooks, stores)  
**After**: Files grouped by feature (auth, products, pos)

**Benefits**:
- Easier to locate feature code
- Self-contained feature modules
- Easier to add/remove features
- Better code splitting

### 2. DTO Pattern (Backend)
**Before**: Direct entity usage  
**After**: Separate DTOs for request/response

```typescript
// apps/backend/src/features/products/dto/
export class CreateProductDto { /* ... */ }
export class ProductResponseDto { /* ... */ }
export class ProductListDto {
  data: ProductResponseDto[];
  meta: PaginationMeta;
}
```

### 3. Types Directory (Both)
**Before**: Types scattered across files  
**After**: Centralized types directory

**Benefits**:
- Single source of truth
- Easy to import types
- Version control tracking

### 4. Service Layer Separation
**Backend**:
- Controllers (HTTP layer)
- Services (business logic)
- Repositories (data access)
- Each with separate file

**Frontend**:
- Components (UI)
- Hooks (logic)
- Stores (state)
- Services (API)
- Each clearly separated

### 5. Middleware/Interceptor Pattern
**Backend**:
- Authentication
- Validation
- Rate limiting
- CSRF
- Audit logging
- Tenant isolation
- Request tracking

**Frontend**:
- Token refresh interceptor
- Error handling interceptor
- Response normalization
- Request queuing

### 6. Error Handling Pattern
**Backend**:
- Custom error classes in core/errors/
- Centralized error middleware
- Normalized error responses

**Frontend**:
- Error boundary component
- Global error store
- Error interceptor
- User-friendly error messages

### 7. Testing Structure
```
test/
├── unit/        - Isolated unit tests (services, utils)
├── integration/ - Feature integration tests
├── e2e/         - Full user flow tests
└── fixtures/    - Test data
```

### 8. Configuration Management
**Before**: Config scattered across app  
**After**: Centralized in `config/` directory

```typescript
// apps/backend/src/config/
export * from './app.config';
export * from './database.config';
export * from './cache.config';
export * from './jwt.config';
```

---

## Migration Path

### Phase 1: Backend (Week 1-2)
1. Create new folder structure
2. Move files by feature
3. Create DTOs
4. Centralize types
5. Create config files

### Phase 2: Frontend (Week 2-3)
1. Create feature-based structure
2. Move components, hooks, stores
3. Create types directory
4. Create shared utilities
5. Update imports

### Phase 3: Services & Utilities (Week 3)
1. Extract service interfaces
2. Create utility modules
3. Implement decorators/guards (backend)
4. Implement interceptors (frontend)

### Phase 4: Testing (Week 4)
1. Set up test infrastructure
2. Add unit tests
3. Add integration tests
4. Add e2e tests

---

## File Naming Conventions

### Backend
```
entity.ts           - Domain entities
*.service.ts        - Business logic
*.repository.ts     - Data access
*.controller.ts     - HTTP handlers
*.validator.ts      - Input validation
*.routes.ts         - Route definitions
*.dto.ts            - Request/response DTOs
*.types.ts          - TypeScript types
*.decorator.ts      - Custom decorators
*.guard.ts          - Route guards
*.middleware.ts     - Express middleware
*.filter.ts         - Error filters
*.interceptor.ts    - Response interceptors
*.config.ts         - Configuration
```

### Frontend
```
*.tsx               - React components
*.ts                - Logic (hooks, services, utils)
*.types.ts          - TypeScript types
*.test.tsx          - Component tests
*.test.ts           - Logic tests
*.styles.ts         - Styled components / CSS-in-JS
*.store.ts          - Zustand stores
*.service.ts        - API/external services
```

---

## Import Path Aliases

```json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/features/*": ["features/*"],
      "@/shared/*": ["shared/*"],
      "@/config/*": ["config/*"],
      "@/core/*": ["core/*"],
      "@/common/*": ["common/*"],
      "@/infrastructure/*": ["infrastructure/*"],
      "@/interfaces/*": ["interfaces/*"]
    }
  }
}
```

**Usage**:
```typescript
// Instead of: import from '../../../shared/...'
import { Button } from '@/shared/components/ui/button';
import { useApi } from '@/shared/hooks/use-api';
import { ProductService } from '@/features/products/services/product.service';
```

---

## Index Files (Barrel Exports)

Create `index.ts` in each directory for cleaner imports:

```typescript
// apps/backend/src/features/products/index.ts
export * from './product.controller';
export * from './product.service';
export * from './product.routes';
export * from './types/product.types';

// Usage:
import { ProductController, ProductService } from '@/features/products';
```

---

## Benefits of Recommended Structure

✅ **Scalability**: Easy to add new features  
✅ **Maintainability**: Clear folder organization  
✅ **Testability**: Isolated modules with clear boundaries  
✅ **Type Safety**: Centralized type definitions  
✅ **Developer Experience**: Easy to navigate, understand intent  
✅ **Code Reusability**: Shared components/utilities  
✅ **Performance**: Better code splitting  
✅ **CI/CD**: Easier to optimize build/test pipelines  

---

## Estimated Migration Effort

- **Backend**: 4-5 days
- **Frontend**: 3-4 days
- **Total**: 1 week

**Can be done incrementally without breaking builds**.

---

## Next Steps

1. Review structure with team
2. Create migration plan
3. Use branch for migration work
4. Update imports gradually
5. Update documentation
6. Update CI/CD if needed

This structure will scale to 100k+ LOC while maintaining clarity and developer experience.
