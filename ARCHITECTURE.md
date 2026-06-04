# Enterprise POS System - Architecture & Implementation Plan

**Version**: 1.0.0  
**Date**: May 2026  
**Status**: Production Ready  
**Target System**: Accurate POS-like Cashier Engine

---

## Table of Contents

1. [Overview](#overview)
2. [Monorepo Structure](#monorepo-structure)
3. [Dependency Management Plan](#dependency-management-plan)
4. [Naming Conventions](#naming-conventions)
5. [Backend Architecture](#backend-architecture)
6. [Frontend Architecture](#frontend-architecture)
7. [Shared Types & Utilities](#shared-types--utilities)
8. [Docker Architecture](#docker-architecture)
9. [Database Architecture (Prisma)](#database-architecture-prisma)
10. [Authentication & Security Flow](#authentication--security-flow)
11. [Development Workflow](#development-workflow)

---

## Overview

This is a **scalable, enterprise-ready POS monorepo** designed for high-performance retail operations. The architecture emphasizes:

- **Clean Architecture**: Separation of concerns with clear layers
- **Modularity**: Independent, reusable components and services
- **Scalability**: Horizontal scaling, caching strategies, async operations
- **Performance**: Optimized rendering, efficient database queries, real-time updates
- **Security**: JWT authentication, role-based access, audit logging
- **Maintainability**: TypeScript, ESLint, consistent patterns
- **DevOps**: Docker containerization, environment-based configuration

### Key Principles

- **Single Responsibility Principle**: Each module/service has one reason to change
- **Dependency Inversion**: High-level modules don't depend on low-level modules
- **DRY (Don't Repeat Yourself)**: Shared utilities and types
- **SOLID Architecture**: Extensible and testable code
- **Real-time First**: WebSocket support for live updates
- **Offline Capable**: Sync queue for offline transactions

---

## Monorepo Structure

```
pos/                                      # Root monorepo
├── apps/
│   ├── backend/                         # Node.js + Express + Prisma backend
│   │   ├── src/
│   │   │   ├── application/             # Business logic, services
│   │   │   ├── infrastructure/          # Database, external services
│   │   │   ├── interfaces/              # HTTP layer (controllers, routes, middleware)
│   │   │   ├── shared/                  # Utilities, helpers, constants
│   │   │   ├── app.ts                   # Express app setup
│   │   │   └── server.ts                # Server entry point
│   │   ├── prisma/
│   │   │   ├── schema.prisma            # Database schema
│   │   │   ├── seed.ts                  # Database seeding
│   │   │   └── migrations/              # Migration history
│   │   ├── tests/                       # Unit & integration tests
│   │   ├── Dockerfile
│   │   ├── .env.example
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── frontend/                        # React + Vite + TypeScript frontend
│   │   ├── src/
│   │   │   ├── components/              # Reusable UI components
│   │   │   ├── features/                # Feature modules (POS, Dashboard, etc.)
│   │   │   ├── pages/                   # Page components
│   │   │   ├── services/                # API clients, WebSocket, localStorage
│   │   │   ├── stores/                  # Zustand stores (state management)
│   │   │   ├── hooks/                   # Custom React hooks
│   │   │   ├── lib/                     # Utilities, helpers
│   │   │   ├── routes/                  # Route configuration
│   │   │   ├── styles/                  # Global styles
│   │   │   ├── types/                   # TypeScript types
│   │   │   ├── main.tsx                 # React entry point
│   │   │   └── index.css                # Global CSS
│   │   ├── public/                      # Static assets
│   │   ├── tests/                       # Unit & integration tests
│   │   ├── Dockerfile
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.ts
│   │   └── tsconfig.json
│   │
│   └── shared/                          # Shared types & constants (FUTURE)
│       ├── src/
│       │   ├── types/
│       │   │   ├── index.ts             # Re-exports
│       │   │   ├── api.types.ts         # API request/response types
│       │   │   ├── auth.types.ts        # Authentication types
│       │   │   ├── pos.types.ts         # POS-specific types
│       │   │   ├── transaction.types.ts # Transaction types
│       │   │   └── payment.types.ts     # Payment types
│       │   ├── constants/
│       │   │   ├── index.ts
│       │   │   ├── api.constants.ts     # API endpoints
│       │   │   ├── errors.constants.ts  # Error codes
│       │   │   └── pos.constants.ts     # POS constants (discounts, taxes)
│       │   ├── utils/
│       │   │   ├── index.ts
│       │   │   ├── validation.ts        # Input validation
│       │   │   ├── formatting.ts        # Data formatting
│       │   │   └── calculations.ts      # Business logic calculations
│       │   └── index.ts                 # Package entry point
│       ├── package.json
│       └── tsconfig.json
│
├── docs/                                # Architecture & documentation
│   ├── ARCHITECTURE.md                  # This file
│   ├── API_SPECIFICATION.md             # REST API documentation
│   ├── DATABASE_SCHEMA.md               # Database schema details
│   ├── DEVELOPMENT.md                   # Development setup guide
│   └── DEPLOYMENT.md                    # Deployment guide
│
├── docker-compose.yml                   # Docker composition (dev & prod)
├── .env.example                         # Environment variables template
├── package.json                         # Root package.json (workspaces)
├── .eslintrc.json                       # ESLint configuration
├── .gitignore
├── .dockerignore
├── tsconfig.base.json                   # Base TypeScript config
└── README.md                            # Project README

```

---

## Dependency Management Plan

### Root Level (package.json)

**Purpose**: Define workspaces and shared build scripts

```json
{
  "name": "accurate-modern-pos",
  "private": true,
  "version": "1.0.0",
  "workspaces": ["apps/*", "apps/shared"],
  "engines": { "node": ">=20.0.0", "npm": ">=10.0.0" }
}
```

### Backend Dependencies

**Core Framework**
- `express@^4.21.0` - HTTP server framework
- `socket.io@^4.8.0` - Real-time communication
- `compression@^1.7.0` - Response compression

**Database & ORM**
- `@prisma/client@^5.22.0` - ORM with migrations
- `prisma@^5.22.0` - CLI tools (dev)

**Authentication & Security**
- `jsonwebtoken@^9.0.0` - JWT token management
- `bcryptjs@^2.4.0` - Password hashing
- `helmet@^8.0.0` - HTTP security headers
- `express-rate-limit@^7.4.0` - Rate limiting
- `cors@^2.8.0` - CORS middleware

**Validation & Serialization**
- `zod@^3.23.0` - Schema validation & type inference

**Logging & Monitoring**
- `pino@^9.4.0` - Logger
- `pino-http@^10.3.0` - HTTP request logging
- `pino-pretty@^13.0.0` - Pretty log formatting (dev)

**File Handling**
- `multer@^1.4.0` - File upload handling

**Environment Management**
- `dotenv@^16.4.0` - Environment variables

**Dev Dependencies**
- `typescript@^5.6.0` - TypeScript compiler
- `tsx@^4.19.0` - TypeScript executor (hot reload)
- `@types/*` - Type definitions
- `eslint@^9.15.0` - Code linting
- `vitest@^2.1.0` - Unit testing
- `@typescript-eslint/*` - TypeScript linting

### Frontend Dependencies

**Core Framework**
- `react@^18.3.0` - UI library
- `react-dom@^18.3.0` - DOM rendering
- `react-router-dom@^6.28.0` - Client-side routing

**State Management**
- `zustand@^5.0.0` - Lightweight state management

**API Communication**
- `axios@^1.7.0` - HTTP client
- `socket.io-client@^4.8.0` - WebSocket client

**UI Components & Styling**
- `tailwindcss@^3.4.0` - Utility-first CSS
- `@radix-ui/react-*@^1.x` - Accessible components (dialog, dropdown, etc.)
- `lucide-react@^0.468.0` - Icon library
- `tailwind-merge@^2.5.0` - Merge Tailwind classes
- `class-variance-authority@^0.7.0` - Component variant management
- `clsx@^2.1.0` - Conditional className utility

**Form Handling**
- `react-hook-form@^7.53.0` - Form state management
- `@hookform/resolvers@^3.9.0` - Form validation resolvers
- `zod@^3.23.0` - Schema validation

**Charts & Visualizations**
- `recharts@^2.13.0` - React charting library

**Printing**
- `react-to-print@^3.0.0` - Print functionality

**Dev Dependencies**
- `typescript@^5.6.0` - TypeScript compiler
- `vite@^5.4.0` - Build tool
- `@vitejs/plugin-react@^4.3.0` - React plugin for Vite
- `@types/*` - Type definitions
- `eslint@^9.15.0` - Code linting
- `vitest@^2.1.0` - Unit testing
- `@typescript-eslint/*` - TypeScript linting

### Shared Package Dependencies (Future)

```json
{
  "name": "@pos/shared",
  "dependencies": {
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0"
  }
}
```

### Peer Dependencies Strategy

- All apps use **Zod** for validation (centralized schema definitions)
- **TypeScript** across all apps with shared base config
- **Testing**: Vitest for backend and frontend
- **Linting**: ESLint + TypeScript ESLint rules

---

## Naming Conventions

### File & Folder Naming

| Category | Convention | Example |
|----------|-----------|---------|
| **Folders** | kebab-case | `auth-module`, `user-service`, `ui-components` |
| **Components** | PascalCase | `ProductCard.tsx`, `TransactionModal.tsx` |
| **Hooks** | camelCase, prefix `use` | `useAuth.ts`, `useCartCalculation.ts` |
| **Services** | camelCase, suffix `service` | `authService.ts`, `transactionService.ts` |
| **Stores** | camelCase, suffix `store` | `authStore.ts`, `cartStore.ts` |
| **Utils/Helpers** | camelCase, prefix or suffix utility | `formatCurrency.ts`, `calculateDiscount.ts` |
| **Types/Interfaces** | PascalCase, suffix `Type` or `Interface` | `UserType.ts`, `TransactionInterface.ts` |
| **Constants** | UPPER_SNAKE_CASE | `API_BASE_URL`, `MAX_CART_ITEMS` |
| **Tests** | `*.spec.ts` or `*.test.ts` | `auth.service.spec.ts`, `useCart.test.ts` |
| **Middleware** | camelCase, suffix `middleware` | `authMiddleware.ts`, `errorMiddleware.ts` |
| **Controllers** | PascalCase, suffix `Controller` | `AuthController.ts`, `TransactionController.ts` |
| **Routes** | camelCase, suffix `routes` | `authRoutes.ts`, `productRoutes.ts` |

### Code Structure Naming

#### Backend Services

```
src/application/services/
├── auth.service.ts            # Authentication logic
├── user.service.ts            # User management
├── product.service.ts         # Product management
├── inventory.service.ts       # Stock management
├── transaction.service.ts     # Transaction processing
├── payment.service.ts         # Payment processing
├── discount.service.ts        # Discount calculation
├── tax.service.ts             # Tax calculation
├── customer.service.ts        # Customer management
├── receipt.service.ts         # Receipt generation
├── sync.service.ts            # Offline sync
└── audit.service.ts           # Audit logging
```

#### Backend Repositories

```
src/infrastructure/repositories/
├── user.repository.ts
├── product.repository.ts
├── transaction.repository.ts
├── customer.repository.ts
├── inventory.repository.ts
└── stock-movement.repository.ts
```

#### Frontend Stores (Zustand)

```
src/stores/
├── auth.store.ts              # Authentication state
├── pos.store.ts               # POS cashier state
├── cart.store.ts              # Shopping cart state
├── inventory.store.ts         # Inventory state
├── ui.store.ts                # UI state (modals, notifications)
├── sync.store.ts              # Offline sync state
└── report.store.ts            # Report state
```

#### Frontend Hooks

```
src/hooks/
├── useAuth.ts                 # Auth operations
├── useCart.ts                 # Cart operations
├── useTransaction.ts          # Transaction operations
├── usePayment.ts              # Payment processing
├── useInventory.ts            # Inventory queries
├── useReceipt.ts              # Receipt operations
├── useSync.ts                 # Offline sync
├── useBarcode.ts              # Barcode scanner
├── useKeyboardShortcuts.ts    # Keyboard events
└── useOptimisticUpdate.ts     # Optimistic updates
```

#### Frontend Features

```
src/features/
├── pos/                       # POS cashier module
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── types/
│   ├── stores/
│   └── index.ts
├── dashboard/
├── inventory/
├── reports/
├── transactions/
└── customers/
```

### Environment Variables Naming

```
# Backend
NODE_ENV=production
PORT=4000
LOG_LEVEL=info

# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# JWT
JWT_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=https://pos.example.com

# Optional: Redis, AWS S3, etc.
REDIS_URL=redis://localhost:6379
AWS_S3_BUCKET=pos-uploads
AWS_REGION=us-east-1

# Frontend
VITE_API_BASE_URL=https://api.pos.example.com
VITE_SOCKET_URL=wss://api.pos.example.com
VITE_ENVIRONMENT=production
```

---

## Backend Architecture

### Layered Clean Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    HTTP Layer (Interfaces)                  │
│                  Controllers, Routes, Middleware            │
└─────────────────────────────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────┐
│               Application Layer (Services)                  │
│         Business Logic, Transactions, Calculations          │
└─────────────────────────────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────┐
│          Infrastructure Layer (Data Access)                 │
│           Repositories, Database Queries, External APIs     │
└─────────────────────────────────────────────────────────────┘
                             ↓
┌─────────────────────────────────────────────────────────────┐
│                    Database Layer                           │
│              PostgreSQL via Prisma ORM                      │
└─────────────────────────────────────────────────────────────┘
```

### Backend Module Structure

#### 1. **Authentication Module** (`auth.service.ts`)

**Responsibilities**:
- User login/logout
- JWT token generation & validation
- Refresh token rotation
- Session management
- Password hashing
- Multi-device session tracking

**Key Methods**:
```typescript
- login(email, password, deviceInfo): { accessToken, refreshToken }
- refreshToken(token): { accessToken, refreshToken }
- logout(sessionId)
- validateToken(token): DecodedPayload
- revokeSession(sessionId, reason)
```

#### 2. **User Management Module** (`user.service.ts`)

**Responsibilities**:
- CRUD operations for users
- Role & permission management
- User status management
- Profile management

**Key Methods**:
```typescript
- createUser(userData)
- updateUser(userId, userData)
- deleteUser(userId)
- assignRole(userId, roleId)
- getRolePermissions(userId)
```

#### 3. **Product Module** (`product.service.ts`)

**Responsibilities**:
- Product CRUD
- Category management
- Barcode handling
- Product pricing & attributes

**Key Methods**:
```typescript
- getProductByBarcode(barcode)
- createProduct(productData)
- updateProduct(productId, data)
- searchProducts(query, filters)
- getProductsByCategory(categoryId)
```

#### 4. **Inventory Module** (`inventory.service.ts`)

**Responsibilities**:
- Stock level management
- Stock movements tracking (IN, OUT, SALE, RETURN, etc.)
- Stock validation
- Low stock alerts
- Stock opname

**Key Methods**:
```typescript
- getStockLevel(productId, outletId)
- validateStock(productId, quantity, outletId)
- updateStock(productId, quantity, type, reference)
- recordStockMovement(movement)
- getStockHistory(productId)
```

#### 5. **Transaction Module** (`transaction.service.ts`)

**Responsibilities**:
- Transaction creation & management
- Transaction status tracking (HOLD, COMPLETED, VOID, REFUNDED)
- Transaction items management
- Transactional integrity
- Rollback handling

**Key Methods**:
```typescript
- createTransaction(transactionData): transaction
- updateTransaction(transactionId, data)
- holdTransaction(transactionId, reason)
- recallTransaction(transactionId)
- voidTransaction(transactionId, reason)
- completeTransaction(transactionId): receipt
```

#### 6. **Payment Module** (`payment.service.ts`)

**Responsibilities**:
- Payment processing
- Multi-payment handling
- Split payment calculation
- Payment status tracking
- Payment method validation

**Key Methods**:
```typescript
- processPayment(payment): { status, reference }
- splitPayment(amount, methods): splitDetails
- calculateChange(paid, total)
- validatePaymentMethod(method)
- recordPayment(transactionId, payment)
```

#### 7. **Discount Module** (`discount.service.ts`)

**Responsibilities**:
- Discount calculation & application
- Discount type handling (percentage, fixed, tiered)
- Member discount
- Loyalty points conversion

**Key Methods**:
```typescript
- calculateDiscount(amount, discountType, value): discountAmount
- applyMemberDiscount(amount, customerId)
- validateDiscount(discountId)
- calculateLoyaltyPoints(amount, customerId)
```

#### 8. **Tax Module** (`tax.service.ts`)

**Responsibilities**:
- Tax calculation
- Multi-tax handling
- Tax exemption
- Tax reporting

**Key Methods**:
```typescript
- calculateTax(amount, taxId): taxAmount
- calculateTotalTax(items): taxBreakdown
- isTaxExempt(productId, customerId)
```

#### 9. **Customer Module** (`customer.service.ts`)

**Responsibilities**:
- Customer management
- Membership tracking
- Loyalty points
- Customer history

**Key Methods**:
```typescript
- createCustomer(customerData)
- getCustomerByPhone(phone)
- updateLoyaltyPoints(customerId, points)
- getCustomerHistory(customerId)
```

#### 10. **Receipt Module** (`receipt.service.ts`)

**Responsibilities**:
- Receipt generation (text, HTML, PDF)
- Thermal printer support
- Receipt printing
- Receipt storage & retrieval

**Key Methods**:
```typescript
- generateReceipt(transactionId): ReceiptData
- printReceipt(transactionId, printerType)
- formatReceiptText(transaction): string
- generateReceiptHTML(transaction): string
```

#### 11. **Sync Module** (`sync.service.ts`)

**Responsibilities**:
- Offline sync queue management
- Transaction queuing
- Sync status tracking
- Conflict resolution

**Key Methods**:
```typescript
- queueTransaction(transaction)
- syncQueue(): { success, failed }
- resolveSyncConflict(transaction)
- getPendingTransactions()
```

#### 12. **Audit Module** (`audit.service.ts`)

**Responsibilities**:
- Audit logging
- User action tracking
- Data change tracking
- Compliance logging

**Key Methods**:
```typescript
- logAction(userId, action, entity, changes)
- getAuditLog(filters): AuditLog[]
- getChangeHistory(entityType, entityId)
```

### Backend File Organization

```
src/
├── application/
│   └── services/
│       ├── auth.service.ts
│       ├── user.service.ts
│       ├── product.service.ts
│       ├── inventory.service.ts
│       ├── transaction.service.ts
│       ├── payment.service.ts
│       ├── discount.service.ts
│       ├── tax.service.ts
│       ├── customer.service.ts
│       ├── receipt.service.ts
│       ├── sync.service.ts
│       └── audit.service.ts
│
├── infrastructure/
│   ├── repositories/
│   │   ├── base.repository.ts        # Abstract base class
│   │   ├── user.repository.ts
│   │   ├── product.repository.ts
│   │   ├── transaction.repository.ts
│   │   ├── payment.repository.ts
│   │   ├── customer.repository.ts
│   │   └── inventory.repository.ts
│   │
│   └── external/
│       ├── printer.adapter.ts        # Printer integration
│       ├── barcode.adapter.ts        # Barcode scanner
│       └── payment-gateway.adapter.ts
│
├── interfaces/
│   └── http/
│       ├── app.ts                    # Express app setup
│       ├── server.ts                 # Server initialization
│       ├── types.ts                  # HTTP types
│       │
│       ├── controllers/
│       │   ├── auth.controller.ts
│       │   ├── user.controller.ts
│       │   ├── product.controller.ts
│       │   ├── inventory.controller.ts
│       │   ├── transaction.controller.ts
│       │   ├── payment.controller.ts
│       │   ├── customer.controller.ts
│       │   └── report.controller.ts
│       │
│       ├── routes/
│       │   ├── index.ts
│       │   ├── auth.routes.ts
│       │   ├── user.routes.ts
│       │   ├── product.routes.ts
│       │   ├── inventory.routes.ts
│       │   ├── transaction.routes.ts
│       │   ├── payment.routes.ts
│       │   └── report.routes.ts
│       │
│       ├── middlewares/
│       │   ├── auth.middleware.ts
│       │   ├── error.middleware.ts
│       │   ├── validate.middleware.ts
│       │   ├── audit.middleware.ts
│       │   └── rate-limit.middleware.ts
│       │
│       └── utils/
│           ├── query.ts              # Query parsing
│           └── response.ts            # Response formatting
│
├── shared/
│   ├── config.ts                     # Configuration
│   ├── constants.ts
│   ├── env.ts                        # Environment validation
│   ├── errors.ts                     # Custom error classes
│   ├── logger.ts                     # Pino logger instance
│   ├── prisma.ts                     # Prisma client singleton
│   ├── socket.ts                     # Socket.io instance
│   ├── decorators.ts                 # TypeScript decorators
│   ├── types.ts                      # Shared types
│   └── utils.ts                      # Utility functions
│
└── __tests__/
    ├── unit/
    │   ├── services/
    │   └── repositories/
    └── integration/
        └── api/
```

### Backend Request Flow

```
HTTP Request
    ↓
Express Middleware Stack
  - CORS, compression, security headers
  - Request logging
  - Error handling
    ↓
Route Handler (routes/*.ts)
    ↓
Controller Method (controllers/*.ts)
  - Request parsing
  - Input validation (middleware)
    ↓
Service Method (services/*.ts)
  - Business logic
  - Transaction management
  - Error handling
    ↓
Repository Method (repositories/*.ts)
  - Database queries
  - Data transformation
    ↓
Prisma Client
    ↓
PostgreSQL Database
    ↓
Response
  - Transformation
  - Status code
  - Headers
    ↓
HTTP Response
```

---

## Frontend Architecture

### Component-Driven Architecture

```
Frontend (React + Vite + TypeScript)
│
├── Shared Components (UI Kit)
│   └── Built with shadcn/ui + Tailwind
│
├── Feature Modules
│   ├── POS Cashier
│   ├── Inventory
│   ├── Reports
│   ├── Transactions
│   ├── Customers
│   └── Dashboard
│
├── State Management (Zustand Stores)
│   ├── Auth Store
│   ├── POS Store
│   ├── Cart Store
│   └── UI Store
│
├── Services Layer
│   ├── API Client (axios)
│   ├── WebSocket Client
│   └── localStorage Manager
│
└── Utilities & Hooks
    ├── Custom Hooks
    ├── Formatting Utilities
    └── Calculation Utilities
```

### Frontend File Organization

```
src/
├── components/                       # Reusable UI components
│   ├── layout/
│   │   ├── app-layout.tsx           # Main layout wrapper
│   │   ├── sidebar.tsx              # Navigation sidebar
│   │   ├── header.tsx               # Header component
│   │   └── footer.tsx               # Footer component
│   │
│   └── ui/                          # shadcn/ui components
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── form.tsx
│       ├── table.tsx
│       ├── dropdown.tsx
│       ├── tooltip.tsx
│       ├── badge.tsx
│       ├── skeleton.tsx
│       ├── toast.tsx
│       ├── select.tsx
│       ├── tabs.tsx
│       └── modal.tsx
│
├── features/                        # Feature-based modules
│   ├── pos/                         # POS Cashier Module
│   │   ├── components/
│   │   │   ├── cart-summary.tsx
│   │   │   ├── cart-items.tsx
│   │   │   ├── payment-modal.tsx
│   │   │   ├── discount-modal.tsx
│   │   │   ├── barcode-input.tsx
│   │   │   ├── product-picker.tsx
│   │   │   ├── receipt-preview.tsx
│   │   │   └── keyboard-shortcuts.tsx
│   │   ├── hooks/
│   │   │   ├── useCartCalculation.ts
│   │   │   ├── usePaymentProcessing.ts
│   │   │   ├── useDiscountEngine.ts
│   │   │   ├── useTaxCalculation.ts
│   │   │   ├── useReceipt.ts
│   │   │   ├── useBarcodeScan.ts
│   │   │   ├── useKeyboardShortcuts.ts
│   │   │   └── useOfflineSync.ts
│   │   ├── services/
│   │   │   ├── pos.service.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── receipt.service.ts
│   │   │   └── offline-sync.service.ts
│   │   ├── stores/
│   │   │   ├── pos.store.ts
│   │   │   ├── cart.store.ts
│   │   │   └── sync.store.ts
│   │   ├── types/
│   │   │   ├── index.ts
│   │   │   ├── cart.types.ts
│   │   │   └── payment.types.ts
│   │   └── index.ts
│   │
│   ├── dashboard/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   └── index.ts
│   │
│   ├── inventory/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   └── index.ts
│   │
│   ├── reports/
│   ├── transactions/
│   ├── customers/
│   ├── auth/
│   └── settings/
│
├── pages/                           # Page components
│   ├── login-page.tsx
│   ├── dashboard-page.tsx
│   ├── pos-page.tsx
│   ├── inventory-page.tsx
│   ├── transactions-page.tsx
│   ├── reports-page.tsx
│   ├── customers-page.tsx
│   └── not-found-page.tsx
│
├── stores/                          # Zustand stores (global state)
│   ├── auth.store.ts
│   ├── pos.store.ts
│   ├── cart.store.ts
│   ├── inventory.store.ts
│   ├── ui.store.ts
│   ├── sync.store.ts
│   └── report.store.ts
│
├── services/                        # API & external services
│   ├── api.ts                       # Axios instance & interceptors
│   ├── api-client.ts                # Typed API client
│   ├── socket.ts                    # WebSocket client
│   ├── storage.ts                   # localStorage management
│   └── print.service.ts             # Print utilities
│
├── hooks/                           # Custom hooks
│   ├── useAuth.ts
│   ├── useCart.ts
│   ├── useTransaction.ts
│   ├── usePayment.ts
│   ├── useInventory.ts
│   ├── useReceipt.ts
│   ├── useSync.ts
│   ├── useBarcode.ts
│   ├── useKeyboardShortcuts.ts
│   ├── useOptimisticUpdate.ts
│   └── usePersistentState.ts
│
├── lib/                             # Utilities & helpers
│   ├── utils.ts
│   ├── formatting.ts                # Number, currency formatting
│   ├── calculations.ts              # Business calculations
│   ├── validation.ts                # Input validation
│   ├── storage.ts                   # localStorage helpers
│   ├── constants.ts                 # Frontend constants
│   ├── errors.ts                    # Error handling
│   └── retry.ts                     # Retry logic for API calls
│
├── routes/                          # Route configuration
│   ├── router.tsx
│   ├── protected-route.tsx
│   └── route-config.ts
│
├── types/                           # TypeScript types
│   ├── index.ts
│   ├── api.types.ts
│   ├── auth.types.ts
│   ├── pos.types.ts
│   ├── transaction.types.ts
│   ├── payment.types.ts
│   ├── inventory.types.ts
│   └── ui.types.ts
│
├── styles/
│   ├── index.css                    # Global CSS
│   ├── variables.css                # CSS variables (theme)
│   └── animations.css               # Keyframe animations
│
├── main.tsx                         # React entry point
├── index.css                        # Global CSS
└── vite-env.d.ts                    # Vite type declarations

public/
├── favicon.ico
├── logo.svg
└── icons/                           # Icon assets

tests/
├── unit/
│   ├── hooks/
│   ├── utils/
│   └── stores/
└── integration/
    └── pages/
```

### Frontend State Management (Zustand Stores)

#### 1. **Auth Store** (`auth.store.ts`)

```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: Error | null;
  
  login: (credentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  setUser: (user: User) => void;
  clearError: () => void;
}
```

#### 2. **POS Store** (`pos.store.ts`)

```typescript
interface POSState {
  currentTransaction: Transaction | null;
  heldTransactions: Transaction[];
  selectedCustomer: Customer | null;
  cashierShift: CashierShift | null;
  
  startTransaction: () => void;
  holdTransaction: (reason?: string) => void;
  recallTransaction: (id: string) => void;
  selectCustomer: (customer: Customer) => void;
  startCashierShift: (openingBalance: number) => void;
  endCashierShift: () => Promise<CashierShiftSummary>;
}
```

#### 3. **Cart Store** (`cart.store.ts`)

```typescript
interface CartState {
  items: CartItem[];
  subtotal: number;
  totalTax: number;
  totalDiscount: number;
  total: number;
  
  addItem: (product: Product, quantity: number) => void;
  removeItem: (productId: string) => void;
  updateItemQuantity: (productId: string, quantity: number) => void;
  applyDiscount: (discount: Discount) => void;
  clearCart: () => void;
  recalculateTotals: () => void;
}
```

#### 4. **Inventory Store** (`inventory.store.ts`)

```typescript
interface InventoryState {
  products: Product[];
  categories: Category[];
  selectedCategory: Category | null;
  searchQuery: string;
  
  fetchProducts: () => Promise<void>;
  searchProducts: (query: string) => void;
  selectCategory: (category: Category) => void;
  validateStock: (productId: string, quantity: number) => boolean;
}
```

#### 5. **UI Store** (`ui.store.ts`)

```typescript
interface UIState {
  modals: {
    payment: boolean;
    discount: boolean;
    receipt: boolean;
    customer: boolean;
  };
  notifications: Notification[];
  
  openModal: (modalName: string) => void;
  closeModal: (modalName: string) => void;
  addNotification: (notification: Notification) => void;
  removeNotification: (id: string) => void;
}
```

#### 6. **Sync Store** (`sync.store.ts`)

```typescript
interface SyncState {
  isOnline: boolean;
  syncQueue: QueuedTransaction[];
  isSyncing: boolean;
  lastSyncTime: Date | null;
  
  addToQueue: (transaction: Transaction) => void;
  syncQueue: () => Promise<SyncResult>;
  setOnlineStatus: (status: boolean) => void;
  getSyncStatus: () => SyncStatus;
}
```

### Frontend Hooks

#### Key Custom Hooks

1. **useAuth** - Authentication operations
   - Login, logout, token refresh
   - User context access

2. **useCart** - Cart calculations
   - Add/remove items
   - Calculate totals, tax, discount
   - Optimized calculations with memoization

3. **useTransaction** - Transaction operations
   - Create, hold, recall transactions
   - Transaction status tracking

4. **usePayment** - Payment processing
   - Calculate change
   - Multi-payment splitting
   - Payment method validation

5. **useInventory** - Stock operations
   - Check stock availability
   - Real-time stock validation
   - Low stock alerts

6. **useReceipt** - Receipt generation
   - Generate receipt data
   - Print receipt
   - Store receipt history

7. **useSync** - Offline synchronization
   - Queue transactions
   - Monitor sync status
   - Retry failed syncs

8. **useBarcode** - Barcode scanning
   - Listen to barcode input
   - Add product via barcode
   - Handle scan errors

9. **useKeyboardShortcuts** - Keyboard operations
   - Quick actions (F1, F2, etc.)
   - Accessibility support
   - Customizable shortcuts

10. **useOptimisticUpdate** - Optimistic UI updates
    - Immediate UI feedback
    - Rollback on error
    - Sync with server

### Frontend Service Layers

#### API Client (`services/api-client.ts`)

```typescript
class APIClient {
  // Auth endpoints
  login(credentials): Promise<AuthResponse>
  logout(): Promise<void>
  refreshToken(token): Promise<TokenResponse>
  
  // Product endpoints
  getProducts(filters?): Promise<Product[]>
  getProductByBarcode(barcode): Promise<Product>
  
  // Transaction endpoints
  createTransaction(data): Promise<Transaction>
  getTransactions(filters?): Promise<Transaction[]>
  updateTransaction(id, data): Promise<Transaction>
  
  // Payment endpoints
  processPayment(transactionId, payment): Promise<PaymentResponse>
  
  // Customer endpoints
  getCustomers(query?): Promise<Customer[]>
  createCustomer(data): Promise<Customer>
  
  // Offline sync
  syncQueue(transactions): Promise<SyncResponse>
}
```

#### WebSocket Service (`services/socket.ts`)

```typescript
class SocketService {
  connect()
  disconnect()
  
  // Real-time events
  onStockUpdate(callback)
  onPriceUpdate(callback)
  onTransactionUpdate(callback)
  onPrinterStatus(callback)
  
  // Emit events
  emitStockQuery(productId)
  emitPriceQuery(productId)
}
```

---

## Shared Types & Utilities

### Shared Package Structure (Future)

```
apps/shared/
├── src/
│   ├── types/
│   │   ├── index.ts                # Re-exports
│   │   ├── api.types.ts            # API request/response
│   │   ├── auth.types.ts           # Auth types
│   │   ├── pos.types.ts            # POS types
│   │   ├── transaction.types.ts    # Transaction types
│   │   ├── payment.types.ts        # Payment types
│   │   ├── inventory.types.ts      # Inventory types
│   │   └── common.types.ts         # Common/shared types
│   │
│   ├── constants/
│   │   ├── index.ts
│   │   ├── api.constants.ts        # API endpoints
│   │   ├── errors.constants.ts     # Error codes & messages
│   │   ├── pos.constants.ts        # POS constants
│   │   └── business.constants.ts   # Business rules
│   │
│   ├── utils/
│   │   ├── index.ts
│   │   ├── validation.ts           # Input validation
│   │   ├── formatting.ts           # Data formatting
│   │   ├── calculations.ts         # Business logic
│   │   └── dates.ts                # Date utilities
│   │
│   ├── schemas/
│   │   ├── index.ts
│   │   ├── auth.schema.ts          # Zod schemas for auth
│   │   ├── transaction.schema.ts   # Transaction schemas
│   │   ├── payment.schema.ts       # Payment schemas
│   │   └── product.schema.ts       # Product schemas
│   │
│   └── index.ts                    # Package entry point
│
├── package.json
└── tsconfig.json
```

### Key Shared Types

```typescript
// auth.types.ts
export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  outletId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// transaction.types.ts
export interface CartItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  number: string;
  outletId: string;
  cashierId: string;
  customerId?: string;
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: TransactionStatus;
  payments: Payment[];
  receipt?: Receipt;
  createdAt: Date;
  completedAt?: Date;
}

// payment.types.ts
export interface Payment {
  id: string;
  method: PaymentMethod;
  amount: number;
  reference?: string;
  status: PaymentStatus;
  processedAt: Date;
}

export interface PaymentMethod {
  type: 'CASH' | 'CARD' | 'QRIS' | 'TRANSFER' | 'E_WALLET';
  amount: number;
}
```

---

## Docker Architecture

### Multi-Stage Build Strategy

#### Dockerfile Structure - Backend

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

# Copy monorepo files
COPY package.json package-lock.json ./
COPY apps/backend ./apps/backend

# Install dependencies
RUN npm ci --workspace=@pos/backend

# Build TypeScript
WORKDIR /app/apps/backend
RUN npm run build

# Stage 2: Runtime
FROM node:20-alpine
WORKDIR /app

# Install production dependencies only
COPY package.json package-lock.json ./
RUN npm ci --production --workspace=@pos/backend

# Copy built code from builder
COPY --from=builder /app/apps/backend/dist ./apps/backend/dist
COPY --from=builder /app/apps/backend/prisma ./apps/backend/prisma

# Expose port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start server
CMD ["node", "apps/backend/dist/server.js"]
```

#### Dockerfile Structure - Frontend

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/frontend ./apps/frontend

RUN npm ci --workspace=@pos/frontend

WORKDIR /app/apps/frontend
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
```

### Docker Compose Configuration

**Development Stack**:
```yaml
version: '3.9'
services:
  postgres:        # Database
  redis:           # Cache & session store (optional)
  backend:         # Node.js API
  frontend:        # React app
```

**Production Considerations**:
- Separate build and runtime stages (multi-stage)
- Minimal runtime images
- Read-only filesystems
- Non-root user execution
- Resource limits (CPU, memory)
- Logging to stdout/stderr

---

## Database Architecture (Prisma)

### Schema Design Principles

1. **Multi-Tenancy**: Tenant isolation via `tenantId`
2. **Soft Deletes**: All entities have `deletedAt` field
3. **Audit Trail**: `createdAt`, `updatedAt` timestamps
4. **Relationships**: Explicit foreign keys with cascade rules
5. **Indexing**: Performance-critical fields indexed
6. **Enums**: Type safety for status fields

### Core Data Models

#### Authentication & Authorization
- **Tenant**: Multi-tenancy support
- **Role**: User roles
- **Permission**: Granular permissions
- **User**: User accounts with roles
- **AuthSession**: Multi-device session management
- **LoginHistory**: Login audit trail
- **EmailVerificationToken**: Email verification

#### Master Data
- **Outlet**: Store locations
- **Category**: Product categories
- **Unit**: Product units (pcs, box, etc.)
- **Supplier**: Supplier information
- **Tax**: Tax rates and types
- **Discount**: Discount rules and types

#### Product Management
- **Product**: Product master data
- **Inventory**: Stock levels per outlet
- **StockMovement**: Stock transaction history

#### POS Operations
- **Transaction**: Sales transactions
- **Payment**: Payment details
- **Receipt**: Receipt storage
- **Customer**: Customer information
- **AuditLog**: User action audit trail

### Critical Indexes

```prisma
// Users - fast login
@@index([email, status])

// Products - barcode lookup (ultra-fast)
@@unique([barcode])
@@index([categoryId])

// Stock - real-time queries
@@unique([productId, outletId])

// Transactions - query by date
@@index([outletId, createdAt])
@@index([cashierId, createdAt])

// Audit - compliance
@@index([userId, createdAt])
@@index([entityType, entityId])
```

### Migration Strategy

```
prisma/
├── migrations/
│   ├── 20260101000000_init/
│   │   └── migration.sql
│   ├── 20260105000000_add_audit_log/
│   │   └── migration.sql
│   └── migration_lock.toml
├── schema.prisma
└── seed.ts
```

**Migration Workflow**:
1. Create schema changes
2. `prisma migrate dev --name <feature>`
3. Review generated SQL
4. Test in development
5. Push to staging
6. `prisma migrate deploy` in production

---

## Authentication & Security Flow

### JWT-Based Authentication with Refresh Token Rotation

#### 1. **Login Flow**

```
┌─────────┐
│  Client │
└────┬────┘
     │
     │ POST /auth/login {email, password}
     ├─────────────────────────────────────────────────┐
     │                                                  │
     ▼                                                  ▼
┌─────────────────────────────────────┐   ┌──────────────────────────┐
│  Backend - Auth Controller          │   │   Database               │
│  1. Validate email exists           │   │                          │
│  2. Verify password                 │   │   - Find user by email   │
│  3. Check if user active            │   │   - Verify password hash │
│  4. Create auth session             │   │   - Create AuthSession   │
│  5. Generate access + refresh token │   │   - Log login            │
│  6. Hash refresh token              │   │                          │
│  7. Store in session                │   │                          │
└────┬────────────────────────────────┘   └──────────────────────────┘
     │
     │ Return {
     │   user: {id, email, name, role},
     │   accessToken: <JWT 15m>,
     │   refreshToken: <JWT 7d>,
     │   expiresIn: 900
     │ }
     │
     ▼
┌─────────────────┐
│  Client Storage │
│  - LocalStorage │  (Consider security implications)
│  - SessionStore │
└─────────────────┘
```

#### 2. **Authenticated Request Flow**

```
┌──────────┐
│  Client  │
└─────┬────┘
      │ GET /api/products
      │ Authorization: Bearer <accessToken>
      │
      ▼
┌────────────────────────────────┐
│  Backend Middleware            │
│  - Extract token from header   │
│  - Verify JWT signature        │
│  - Check token expiration      │
│  - Check token blacklist       │
│  - Validate user permissions   │
└─────┬──────────────────────────┘
      │
      ├─ Valid? ──────────────────┐
      │                           │
      ▼                           ▼
  Continue              Return 401/403 Unauthorized
  to Route
```

#### 3. **Token Refresh Flow**

```
┌──────────────────────────────┐
│  Client detects 401          │
│  OR calls refresh endpoint   │
└──────┬───────────────────────┘
       │
       │ POST /auth/refresh-token
       │ { refreshToken: <token> }
       │
       ▼
┌──────────────────────────────────┐
│  Backend - Auth Service          │
│  1. Validate refresh token       │
│  2. Check token family (JTI)     │
│  3. Verify not revoked           │
│  4. Check session active         │
│  5. Detect token reuse attack    │
│  6. Issue NEW token pair         │
│  7. Invalidate old refresh token │
│  8. Update session               │
└──────┬───────────────────────────┘
       │
       │ Return {
       │   accessToken: <NEW JWT 15m>,
       │   refreshToken: <NEW JWT 7d>,
       │ }
       │
       ▼
  Client updates tokens
  and retries request
```

#### 4. **Logout Flow**

```
┌──────────┐
│  Client  │
└─────┬────┘
      │ POST /auth/logout
      │ Authorization: Bearer <accessToken>
      │
      ▼
┌────────────────────────────────────┐
│  Backend - Auth Service            │
│  1. Extract session ID from token  │
│  2. Revoke auth session            │
│  3. Blacklist refresh token        │
│  4. Blacklist access token         │
│  5. Log logout event               │
└────┬───────────────────────────────┘
     │
     ▼
Database
- Set AuthSession.revokedAt
- Add to TokenBlacklist
```

### Security Features

#### Token Security
- **Access Token**: Short-lived (15 minutes)
- **Refresh Token**: Longer-lived (7 days), stored securely
- **Token Rotation**: Automatic rotation on refresh
- **JTI (JWT ID)**: Unique token identifier
- **Token Family**: Detect reuse attacks
- **Token Blacklist**: Immediate revocation support

#### Session Management
- **Multi-Device Support**: Multiple sessions per user
- **Session Tracking**: Device info, IP, user agent
- **Session Revocation**: Immediate logout from any device
- **Login History**: Audit trail for compliance

#### Password Security
- **Bcrypt Hashing**: `bcryptjs` with salt rounds
- **Password Reset**: Time-limited reset tokens
- **Email Verification**: Token-based email confirmation

#### Request Security
- **Rate Limiting**: Prevent brute force & DoS
- **CORS**: Strict origin validation
- **HTTPS**: Enforced in production
- **Helmet**: Security headers
- **CSRF Protection**: Token validation (if needed)

---

## Development Workflow

### Local Development Setup

#### Prerequisites
```bash
Node.js >= 20.0.0
npm >= 10.0.0
Docker & Docker Compose
PostgreSQL (optional if using Docker)
```

#### Installation & Setup

```bash
# Clone repository
git clone <repo-url>
cd pos

# Install monorepo dependencies
npm install

# Setup environment variables
cp .env.example .env
# Edit .env with local settings

# Start Docker services
docker-compose up -d postgres redis

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (optional)
npm run seed

# Start development servers
npm run dev

# Or run individually
npm run dev:backend      # Terminal 1
npm run dev:frontend     # Terminal 2
```

### Development Scripts

```json
{
  "scripts": {
    "dev": "npm run dev --workspaces",
    "dev:frontend": "npm run dev -w apps/frontend",
    "dev:backend": "npm run dev -w apps/backend",
    "build": "npm run build --workspaces",
    "build:frontend": "npm run build -w apps/frontend",
    "build:backend": "npm run build -w apps/backend",
    "test": "npm run test --workspaces",
    "test:watch": "npm run test -- --watch",
    "lint": "npm run lint --workspaces",
    "lint:fix": "npm run lint -- --fix",
    "prisma:generate": "npm run prisma:generate -w apps/backend",
    "prisma:migrate": "npm run prisma:migrate -w apps/backend",
    "prisma:studio": "npm run prisma:studio -w apps/backend",
    "seed": "npm run seed -w apps/backend",
    "docker:up": "docker compose up --build",
    "docker:down": "docker compose down",
    "docker:logs": "docker compose logs -f"
  }
}
```

### Git Workflow

```
main (production)
  ↑
release/* (staging)
  ↑
develop (integration)
  ↑
feature/* (feature branches)
```

### Code Quality Checklist

Before committing:
- [ ] Run `npm run lint:fix` - Fix linting issues
- [ ] Run `npm run test` - Pass all tests
- [ ] Test in browser - Functional verification
- [ ] Check console for errors/warnings
- [ ] Update types if schema changes
- [ ] Add/update tests for new code
- [ ] Write clear commit messages

### Environment Variables

**.env (Local Development)**
```
# Backend
NODE_ENV=development
PORT=4000
LOG_LEVEL=debug

# Database
DATABASE_URL=postgresql://posuser:pospassword@localhost:5433/posdb

# JWT
JWT_SECRET=dev-access-secret-change-in-production
JWT_REFRESH_SECRET=dev-refresh-secret-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:5173

# Frontend
VITE_API_BASE_URL=http://localhost:4000
VITE_SOCKET_URL=ws://localhost:4000
VITE_ENVIRONMENT=development
```

### Production Deployment Strategy

#### Pre-Deployment

1. **Build & Test**
   ```bash
   npm run build
   npm run test
   npm run lint
   ```

2. **Environment Setup**
   - Secure JWT secrets
   - Production database URL
   - CORS origins for production domains
   - SSL certificates

3. **Database Migrations**
   ```bash
   npm run prisma:migrate deploy
   ```

#### Docker Build & Push

```bash
# Build images
docker build -t pos-backend:latest -f apps/backend/Dockerfile .
docker build -t pos-frontend:latest -f apps/frontend/Dockerfile .

# Push to registry
docker tag pos-backend:latest registry.example.com/pos-backend:latest
docker push registry.example.com/pos-backend:latest
```

#### Deployment Options

1. **Docker Compose** (Small scale)
   ```bash
   docker-compose up -d
   ```

2. **Kubernetes** (Enterprise)
   - Pod resource limits
   - Rolling updates
   - Health checks
   - Persistent volumes for uploads

3. **Cloud Platforms**
   - AWS ECS/Fargate
   - Google Cloud Run
   - Azure Container Instances
   - DigitalOcean App Platform

#### Health Checks & Monitoring

- `/health` endpoint for backend
- Prometheus metrics export
- Error logging & alerting
- Performance monitoring
- Database connection health

---

## Implementation Roadmap

### Phase 1: Foundation (Week 1-2)
- [ ] Finalize folder structure
- [ ] Setup development environment
- [ ] Configure Docker
- [ ] Implement base services & repositories
- [ ] Create shared utilities

### Phase 2: Core Features (Week 3-4)
- [ ] Authentication & authorization
- [ ] Product management
- [ ] Basic inventory
- [ ] User management

### Phase 3: POS Module (Week 5-7)
- [ ] Cart system
- [ ] Transaction processing
- [ ] Payment engine
- [ ] Discount & tax engines
- [ ] Receipt generation

### Phase 4: Advanced Features (Week 8-9)
- [ ] Offline sync
- [ ] Real-time updates (WebSocket)
- [ ] Barcode scanning
- [ ] Thermal printer support

### Phase 5: Polish & Testing (Week 10+)
- [ ] Performance optimization
- [ ] Security audit
- [ ] Comprehensive testing
- [ ] Documentation
- [ ] Deployment setup

---

## Summary

This architecture provides a **scalable, maintainable, and production-ready** foundation for an enterprise POS system. It emphasizes:

✅ **Clean Architecture** - Clear separation of concerns  
✅ **Modularity** - Independent, testable components  
✅ **Scalability** - Horizontal scaling support  
✅ **Type Safety** - Full TypeScript coverage  
✅ **Real-time Ready** - WebSocket support  
✅ **Offline Capable** - Sync queue system  
✅ **Enterprise Practices** - Security, logging, auditing  
✅ **Developer Experience** - Hot reload, clear patterns  

