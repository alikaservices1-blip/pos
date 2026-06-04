# POS Enterprise Architecture Implementation Roadmap

## Overview

This roadmap outlines the transformational steps to convert the POS system from MVP to production-ready enterprise architecture. Estimated timeline: **6 weeks** (can be parallelized).

---

## Phase 1: Critical Fixes (Week 1-2) 🚨

**Goal**: Fix security & data integrity issues. **Cannot ship to production without this.**

### Week 1: Data Integrity & Security

#### Sprint 1.1: Inventory Validation
**Estimated**: 2-3 days  
**Files to Modify**:
- `apps/backend/src/application/services/transaction.service.ts`
- `apps/backend/prisma/schema.prisma` (add constraints)

**Tasks**:
1. Add Prisma transaction constraint on inventory
2. Implement stock validation before checkout
3. Move inventory update inside atomic transaction
4. Add unit tests for race condition prevention
5. Add integration test for concurrent checkouts

**Acceptance Criteria**:
- ✅ Cannot oversell products
- ✅ Concurrent checkouts don't cause negative inventory
- ✅ All tests pass

**Example Implementation**:
```typescript
// apps/backend/src/application/services/transaction.service.ts

async checkout(input: CheckoutInput): Promise<Transaction> {
  return await prisma.$transaction(async (tx) => {
    // Step 1: Validate & lock stock (atomic)
    const inventories = await tx.inventory.findMany({
      where: {
        productId: { in: input.items.map(i => i.productId) },
        outletId: input.outletId
      }
    });

    // Step 2: Verify sufficient stock
    for (const item of input.items) {
      const inv = inventories.find(i => i.productId === item.productId);
      if (!inv || inv.quantity < item.quantity) {
        throw new AppError(409, `Insufficient stock for product: ${item.productId}`, "INSUFFICIENT_STOCK");
      }
    }

    // Step 3: Create transaction
    const transaction = await tx.transaction.create({
      data: {
        // ...
      }
    });

    // Step 4: Decrement inventory (now we know we have stock)
    for (const item of input.items) {
      await tx.inventory.update({
        where: {
          productId_outletId: {
            productId: item.productId,
            outletId: input.outletId
          }
        },
        data: { quantity: { decrement: item.quantity } }
      });

      // Step 5: Record stock movement
      await tx.stockMovement.create({
        data: {
          type: "OUTBOUND",
          quantity: item.quantity,
          // ...
        }
      });
    }

    return transaction;
  });
}
```

---

#### Sprint 1.2: File Upload Security
**Estimated**: 1-2 days  
**Files to Modify**:
- `apps/backend/src/interfaces/http/routes/product.routes.ts`
- `apps/backend/src/interfaces/http/middlewares/upload.middleware.ts` (create new)
- `apps/backend/src/interfaces/http/validators/file.validator.ts` (create new)

**Tasks**:
1. Create file upload validator with multer config
2. Add file type, size, and content-type checks
3. Sanitize filenames (prevent path traversal)
4. Add integration tests
5. Document file upload constraints

**Implementation**:
```typescript
// apps/backend/src/interfaces/http/middlewares/upload.middleware.ts
import multer from 'multer';
import path from 'path';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

const sanitizeFilename = (filename: string) => {
  return filename
    .replace(/[^\w.-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .substring(0, 100);
};

export const uploadMiddleware = multer({
  dest: env.UPLOAD_DIR,
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new AppError(400, 'Only JPG, PNG, WebP allowed', 'INVALID_FILE_TYPE'));
    }

    // Additional MIME-type validation via file-type library
    // This prevents uploading executable files with fake MIME types
    cb(null, true);
  },
  filename: (req, file, cb) => {
    const sanitized = sanitizeFilename(file.originalname);
    cb(null, `${Date.now()}-${sanitized}`);
  }
});
```

---

#### Sprint 1.3: Path Parameter Validation & Input Validation
**Estimated**: 2 days  
**Files to Modify**:
- `apps/backend/src/interfaces/http/validators/` (create shared validators)
- All route files

**Tasks**:
1. Create reusable UUID validator
2. Create param schema validators
3. Apply to all `:id` routes
4. Add validation tests
5. Document validation patterns

**Implementation**:
```typescript
// apps/backend/src/interfaces/http/validators/id.validator.ts
import z from 'zod';

export const idParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID')
  })
});

// Usage in routes:
// router.put('/:id', validate(idParamSchema), validate(productUpdateSchema), handler);
```

---

#### Sprint 1.4: Concurrent Operation Race Conditions
**Estimated**: 1-2 days

**Tasks**:
1. Move inventory checks inside Prisma transaction (covered in 1.1)
2. Add database-level constraints
3. Load test with 100 concurrent checkouts
4. Document concurrent operation patterns

**Database Constraints** (Prisma schema):
```prisma
model Inventory {
  // Add unique constraint to prevent duplicate entries
  @@unique([productId, outletId])
  
  // Add check constraint to prevent negative inventory
  @@check("quantity >= 0")
}
```

---

#### Sprint 1.5: Tenant/Outlet Isolation
**Estimated**: 2-3 days  
**Files to Modify**:
- All service files (`*.service.ts`)
- All controller files (`*.controller.ts`)

**Tasks**:
1. Create helper function to extract tenantId from request
2. Audit all service queries for tenant filtering
3. Add tenantId to all WHERE clauses
4. Add integration tests verifying isolation
5. Create query helper for multi-tenant filtering

**Implementation**:
```typescript
// apps/backend/src/shared/auth.utils.ts
export const getTenantId = (req: Request): string => {
  const user = req.user as JwtPayload;
  if (!user?.outlet?.tenantId) {
    throw new AppError(401, 'Tenant not found in auth', 'TENANT_NOT_FOUND');
  }
  return user.outlet.tenantId;
};

// Usage in services:
const tenantId = getTenantId(req);
const products = await prisma.product.findMany({
  where: {
    tenantId,  // Always filter by tenant
    isActive: true
  }
});
```

---

### Week 2: Error Handling & Configuration

#### Sprint 2.1: Error Response Standardization
**Estimated**: 2 days  
**Files to Modify**:
- `apps/backend/src/shared/errors.ts`
- `apps/backend/src/interfaces/http/middlewares/error.middleware.ts`
- `apps/frontend/src/services/api.ts`

**Tasks**:
1. Define standardized `ErrorResponse` type
2. Update error middleware to normalize all error shapes
3. Update frontend to handle new error format
4. Add tests for all error types

**Implementation**:
```typescript
// apps/backend/src/shared/errors.ts
export type ErrorResponse = {
  status: number;
  code: string;
  message: string;
  errors?: Record<string, string[]>;
  timestamp: string;
  requestId?: string;
};

// apps/backend/src/interfaces/http/middlewares/error.middleware.ts
export const errorMiddleware: ErrorRequestHandler = (err, req, res, next) => {
  const response: ErrorResponse = {
    status: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Internal server error',
    timestamp: new Date().toISOString(),
    requestId: req.id
  };

  if (err instanceof ZodError) {
    response.status = 422;
    response.code = 'VALIDATION_ERROR';
    response.message = 'Validation failed';
    response.errors = err.flatten().fieldErrors;
  } else if (err instanceof AppError) {
    response.status = err.statusCode;
    response.code = err.code;
    response.message = err.message;
  }

  return res.status(response.status).json(response);
};
```

---

#### Sprint 2.2: Environment & Secrets Management
**Estimated**: 1 day

**Tasks**:
1. Remove hardcoded secrets from docker-compose.yml
2. Create `.env.example` files
3. Document secrets setup
4. Update deployment docs

**Files**:
- Create `apps/backend/.env.example`
- Create `apps/frontend/.env.example`
- Update `docker-compose.yml`

---

#### Sprint 2.3: Request Timeout & Connection Pooling
**Estimated**: 1 day  
**Files**:
- `apps/backend/src/server.ts`
- `apps/backend/src/shared/prisma.ts`

**Implementation**:
```typescript
// apps/backend/src/server.ts
const server = http.createServer(app);
server.requestTimeout = 30000; // 30 seconds
server.headersTimeout = 40000; // 40 seconds
server.keepAliveTimeout = 65000; // 65 seconds
server.maxRequestsPerSocket = 100;

// apps/backend/src/shared/prisma.ts
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
});

// Connection pool config via DATABASE_URL:
// postgresql://user:password@localhost:5432/pos?schema=public&pool_connections=10&pool_idle_in_transaction_session_timeout=60000
```

---

## Phase 2: High-Priority Features (Week 3-4) 🟠

**Goal**: Complete missing features and improve performance.

### Week 3: Database & API Improvements

#### Sprint 3.1: Database Indexes
**Estimated**: 1-2 days

**Tasks**:
1. Add missing indexes to schema
2. Run migration
3. Verify index effectiveness with EXPLAIN ANALYZE
4. Document index strategy

**Prisma Schema Updates**:
```prisma
model Transaction {
  @@index([status, createdAt])
  @@index([outletId, createdAt])
  @@index([userId])
}

model Inventory {
  @@index([quantity])  // For low-stock alerts
  @@index([tenantId, outletId])
}

model User {
  @@index([email])
  @@index([deletedAt])
}

model AuditLog {
  @@index([userId, createdAt])
  @@index([action, createdAt])
}
```

---

#### Sprint 3.2: API Response Types & Versioning
**Estimated**: 2-3 days  
**Files**:
- `apps/backend/src/interfaces/http/types.ts`
- `apps/frontend/src/services/api.types.ts` (create)
- All route files

**Tasks**:
1. Create `ApiResponse<T>` wrapper type
2. Define types for all API responses
3. Add API versioning prefix (`/api/v1/`)
4. Update route imports
5. Update frontend API calls with types
6. Add response validation tests

**Implementation**:
```typescript
// apps/backend/src/interfaces/http/types.ts
export type ApiResponse<T> = T extends unknown[]
  ? {
      data: T;
      meta: {
        total: number;
        page: number;
        limit: number;
      };
    }
  : {
      data: T;
    };

// Usage:
res.json<ApiResponse<Product[]>>({
  data: products,
  meta: { total, page, limit }
});
```

---

#### Sprint 3.3: API Validation Completeness
**Estimated**: 2 days

**Tasks**:
1. Create validators for all missing endpoints
2. Add `inventory-movement.validator.ts`
3. Add query parameter validators
4. Add tests for edge cases

---

### Week 4: Features & Completeness

#### Sprint 4.1: Wire Up Missing Service Routes
**Estimated**: 2-3 days  
**Files**:
- `apps/backend/src/interfaces/http/routes/` (all route files)
- `apps/backend/src/interfaces/http/controllers/` (all controller files)

**Tasks**:
1. Create routes for inventory valuation service
2. Create routes for stock opname service
3. Create routes for purchase order service
4. Add route tests
5. Document endpoints

**Example**:
```typescript
// apps/backend/src/interfaces/http/routes/inventory-valuation.routes.ts
import express from 'express';
import { authorize } from '../middlewares/auth.middleware';
import { InventoryValuationController } from '../controllers/inventory-valuation.controller';

const router = express.Router();
const controller = new InventoryValuationController();

router.get(
  '/',
  authorize('view', 'inventory'),
  (req, res) => controller.getValuation(req, res)
);

router.get(
  '/history',
  authorize('view', 'inventory'),
  (req, res) => controller.getHistory(req, res)
);

export default router;
```

---

#### Sprint 4.2: Soft Delete Standardization
**Estimated**: 1-2 days

**Tasks**:
1. Remove `isActive` field from all models
2. Keep only `deletedAt` soft delete pattern
3. Create Prisma migration
4. Create query helper for soft delete filtering
5. Update all queries to use helper

**Implementation**:
```typescript
// apps/backend/src/shared/query.helpers.ts
export const excludeDeleted = <T extends { deletedAt: any }>(
  where?: T
): typeof where => ({
  ...where,
  deletedAt: null
});

// Usage:
const products = await prisma.product.findMany({
  where: excludeDeleted({ categoryId: 123 })
});
```

---

#### Sprint 4.3: Checkout Validation Endpoint
**Estimated**: 1-2 days

**Tasks**:
1. Create `POST /api/v1/transactions/validate` endpoint
2. Check stock without creating transaction
3. Return validation errors
4. Add frontend integration

---

## Phase 3: Performance & Optimization (Week 5) ⚡

**Goal**: Optimize for scale.

### Sprint 5.1: Caching Layer (Redis)
**Estimated**: 2-3 days

**Tasks**:
1. Set up Redis container in docker-compose
2. Implement product list caching
3. Implement dashboard summary caching
4. Add cache invalidation strategy
5. Write integration tests

**Implementation**:
```typescript
// apps/backend/src/shared/redis.ts
import Redis from 'ioredis';

export const redis = new Redis({
  host: env.REDIS_HOST || 'localhost',
  port: env.REDIS_PORT || 6379,
  retryStrategy: (times) => Math.min(times * 50, 2000)
});

// apps/backend/src/application/services/product.service.ts
async list(query: ListQuery) {
  const cacheKey = `products:${JSON.stringify(query)}`;
  
  // Check cache first
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  // Fetch from DB
  const data = await productRepository.findMany(query);

  // Cache for 10 minutes
  await redis.setex(cacheKey, 600, JSON.stringify(data));

  return data;
}

// Invalidate on product update:
async update(id: string, data: UpdateProductInput) {
  const result = await productRepository.update(id, data);
  await redis.del('products:*');  // Invalidate all product caches
  return result;
}
```

---

### Sprint 5.2: Query Optimization
**Estimated**: 1-2 days

**Tasks**:
1. Fix N+1 query problems
2. Use Prisma `include`/`select` for relations
3. Add query performance tests
4. Document efficient query patterns

---

### Sprint 5.3: Rate Limiting
**Estimated**: 1-2 days

**Tasks**:
1. Implement global rate limiter (100 req/min per IP)
2. Add auth endpoint limiter (10 attempts/15min)
3. Add checkout limiter (5 transactions/min per user)
4. Add tests for rate limiting
5. Document rate limit errors to frontend

**Implementation**:
```typescript
// apps/backend/src/interfaces/http/middlewares/rate-limit.middleware.ts
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';

const globalLimiter = rateLimit({
  store: new RedisStore({
    client: redis,
    prefix: 'rl:global:'
  }),
  windowMs: 60 * 1000, // 1 minute
  limit: 100,
  message: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' }
});

const authLimiter = rateLimit({
  store: new RedisStore({
    client: redis,
    prefix: 'rl:auth:'
  }),
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  skipSuccessfulRequests: true
});
```

---

## Phase 4: Testing & Documentation (Week 6) 📚

**Goal**: Ensure quality and maintainability.

### Sprint 6.1: Test Suite
**Estimated**: 3-4 days

**Tasks**:
1. Set up Jest for unit tests
2. Set up integration tests with test database
3. Write critical path tests:
   - Checkout with various scenarios
   - Concurrent transactions
   - Inventory movements
   - Auth & permissions
4. Set up GitHub Actions CI/CD
5. Aim for 70%+ coverage on services

---

### Sprint 6.2: API Documentation
**Estimated**: 2 days

**Tasks**:
1. Set up Swagger/OpenAPI
2. Document all endpoints
3. Provide example requests/responses
4. Add to deployment

---

### Sprint 6.3: Deployment Documentation
**Estimated**: 1-2 days

**Tasks**:
1. Document deployment process
2. Create runbooks for common issues
3. Document monitoring setup
4. Create disaster recovery procedures

---

## Parallel Work Streams

These can be done in parallel with critical fixes:

### Design & Architecture
- [ ] Create DI container if needed
- [ ] Document service layer patterns
- [ ] Design caching strategy
- [ ] Plan multi-tenant scaling approach

### Frontend Improvements (Can start Week 1)
- [ ] Add error boundary
- [ ] Create global error store
- [ ] Add loading states to mutations
- [ ] Create API response types
- [ ] Implement optimistic updates

### DevOps Setup (Can start Week 1)
- [ ] Set up Docker builds
- [ ] Configure docker-compose for different environments
- [ ] Set up monitoring (Sentry, DataDog)
- [ ] Configure database backups
- [ ] Set up CI/CD pipeline

---

## Success Metrics

### Week 1
- [ ] Zero inventory validation issues
- [ ] Zero file upload vulnerabilities
- [ ] All path parameters validated
- [ ] No race conditions in checkouts
- [ ] Tenant isolation enforced

### Week 2
- [ ] All errors have consistent format
- [ ] Secrets not in code
- [ ] Request timeouts configured
- [ ] Connection pooling working

### Week 3
- [ ] Database queries 50%+ faster
- [ ] API versioning in place
- [ ] All services wired up
- [ ] Soft delete standardized

### Week 4
- [ ] 30%+ request reduction via caching
- [ ] No rate limit false positives
- [ ] All tests passing

### Week 5
- [ ] 70%+ test coverage
- [ ] Zero critical issues remaining
- [ ] Performance meets targets (p95 < 500ms)
- [ ] Monitoring configured

### Week 6
- [ ] Ready for production deployment
- [ ] All documentation complete
- [ ] Team trained on operational procedures

---

## Risk Management

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Database migration failures | High | Test migrations on staging database first |
| Breaking changes to API | High | Implement versioning from day 1 |
| Performance regression | Medium | Load test after each phase |
| Data loss during refactoring | High | Backup before structural changes |
| Team capacity | Medium | Parallelize work streams |

---

## Resource Requirements

- **Backend Engineer**: Phases 1-4 (full-time)
- **Frontend Engineer**: Phases 1, 3-4 (part-time)
- **DevOps/Infra**: Phases 1-2, 6 (part-time)
- **QA/Testing**: Phases 2-6 (full-time)

---

## Next Steps

1. Review this roadmap with team
2. Assign owners to each sprint
3. Set up project management tracking
4. Begin Phase 1 Week 1 immediately
5. Schedule weekly syncs to track progress
