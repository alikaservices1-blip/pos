# API Specification Overview

**Version**: 1.0.0  
**Status**: Design Phase  
**Format**: RESTful with WebSocket support

---

## Table of Contents

1. [API Structure](#api-structure)
2. [Authentication](#authentication)
3. [Response Format](#response-format)
4. [Error Handling](#error-handling)
5. [Core Endpoints](#core-endpoints)
6. [POS Endpoints](#pos-endpoints)
7. [WebSocket Events](#websocket-events)
8. [Rate Limiting](#rate-limiting)

---

## API Structure

### Base URL

```
Development: http://localhost:4000
Staging:    https://staging-api.pos.example.com
Production: https://api.pos.example.com
```

### API Versioning

```
GET /api/v1/products              # Version 1
GET /api/v2/products              # Future version
```

Currently: **v1** (will be extended to v2, v3 as needed)

### Content Type

All endpoints use:
```
Content-Type: application/json
Accept: application/json
```

---

## Authentication

### JWT Authentication

All protected endpoints require:

```
Authorization: Bearer <accessToken>
```

#### Example

```bash
curl -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  http://localhost:4000/api/v1/products
```

#### Token Structure

**Access Token** (15 minutes):
```json
{
  "sub": "user-id-123",
  "email": "cashier@pos.com",
  "role": "CASHIER",
  "outletId": "outlet-456",
  "iat": 1234567890,
  "exp": 1234569090
}
```

**Refresh Token** (7 days):
```json
{
  "sub": "user-id-123",
  "type": "refresh",
  "sessionId": "session-xyz",
  "tokenFamily": "family-abc",
  "jti": "token-id-789",
  "iat": 1234567890,
  "exp": 1234740690
}
```

### Login Endpoint

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "cashier@pos.com",
  "password": "password123",
  "deviceInfo": {
    "name": "MacBook Pro",
    "userAgent": "Mozilla/5.0..."
  }
}
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-123",
      "email": "cashier@pos.com",
      "name": "John Cashier",
      "role": "CASHIER",
      "outletId": "outlet-456"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  }
}
```

### Refresh Token Endpoint

```http
POST /api/v1/auth/refresh-token
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

## Response Format

### Success Response

```json
{
  "success": true,
  "data": {
    "id": "123",
    "name": "Product Name"
  },
  "meta": {
    "timestamp": "2026-05-28T10:30:00Z",
    "version": "1.0.0"
  }
}
```

### List Response (with Pagination)

```json
{
  "success": true,
  "data": [
    { "id": "1", "name": "Product 1" },
    { "id": "2", "name": "Product 2" }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 100,
    "totalPages": 5,
    "hasMore": true
  },
  "meta": {
    "timestamp": "2026-05-28T10:30:00Z"
  }
}
```

---

## Error Handling

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "INVALID_INPUT",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  },
  "meta": {
    "timestamp": "2026-05-28T10:30:00Z"
  }
}
```

### Error Codes

| Code | HTTP Status | Meaning |
|------|------------|---------|
| INVALID_INPUT | 400 | Validation failed |
| UNAUTHORIZED | 401 | Invalid credentials |
| FORBIDDEN | 403 | Permission denied |
| NOT_FOUND | 404 | Resource not found |
| CONFLICT | 409 | Resource conflict (e.g., duplicate) |
| RATE_LIMITED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |
| MAINTENANCE | 503 | Service unavailable |

---

## Core Endpoints

### Products

#### Get All Products

```http
GET /api/v1/products
  ?category=electronics
  &search=phone
  &page=1
  &pageSize=20
  &outlet=outlet-123
```

**Response (200)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "prod-1",
      "barcode": "8991234567890",
      "name": "iPhone 15 Pro",
      "sku": "IPHONE-15-PRO",
      "category": "electronics",
      "costPrice": 10000000,
      "sellingPrice": 15000000,
      "tax": { "id": "tax-1", "rate": 10 },
      "stock": {
        "quantity": 50,
        "reorderLevel": 10
      }
    }
  ]
}
```

#### Get Product by Barcode

```http
GET /api/v1/products/barcode/:barcode
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": "prod-1",
    "barcode": "8991234567890",
    "name": "iPhone 15 Pro",
    "sellingPrice": 15000000
  }
}
```

#### Create Product

```http
POST /api/v1/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "barcode": "8991234567890",
  "name": "iPhone 15 Pro",
  "sku": "IPHONE-15-PRO",
  "categoryId": "cat-123",
  "supplierId": "supp-456",
  "costPrice": 10000000,
  "sellingPrice": 15000000,
  "taxId": "tax-1",
  "unit": "pcs"
}
```

---

## POS Endpoints

### Transaction Management

#### Create Transaction

```http
POST /api/v1/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "outletId": "outlet-123",
  "customerId": "cust-456",
  "items": [
    {
      "productId": "prod-1",
      "quantity": 2,
      "unitPrice": 15000000
    }
  ]
}
```

**Response (201)**:
```json
{
  "success": true,
  "data": {
    "id": "txn-789",
    "number": "20260528-000001",
    "items": [
      {
        "productId": "prod-1",
        "quantity": 2,
        "unitPrice": 15000000,
        "subtotal": 30000000
      }
    ],
    "subtotal": 30000000,
    "taxAmount": 3000000,
    "discountAmount": 0,
    "totalAmount": 33000000,
    "status": "OPEN",
    "createdAt": "2026-05-28T10:30:00Z"
  }
}
```

#### Complete Transaction (Payment)

```http
POST /api/v1/transactions/:transactionId/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "payments": [
    {
      "method": "CASH",
      "amount": 33000000
    }
  ]
}
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": "txn-789",
    "number": "20260528-000001",
    "status": "COMPLETED",
    "totalAmount": 33000000,
    "payments": [
      {
        "method": "CASH",
        "amount": 33000000,
        "status": "PAID"
      }
    ],
    "change": 0,
    "receipt": {
      "id": "receipt-123",
      "url": "/receipts/receipt-123.txt"
    },
    "completedAt": "2026-05-28T10:31:00Z"
  }
}
```

#### Hold Transaction

```http
POST /api/v1/transactions/:transactionId/hold
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Customer left temporarily"
}
```

#### Recall Held Transaction

```http
POST /api/v1/transactions/:transactionId/recall
Authorization: Bearer <token>
```

#### Void Transaction

```http
POST /api/v1/transactions/:transactionId/void
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Incorrect barcode scanned"
}
```

### Stock Management

#### Check Stock

```http
GET /api/v1/inventory/:productId/stock
  ?outletId=outlet-123
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "productId": "prod-1",
    "outletId": "outlet-123",
    "quantity": 50,
    "reorderLevel": 10,
    "status": "IN_STOCK"
  }
}
```

#### Get Stock Movements

```http
GET /api/v1/inventory/:productId/movements
  ?from=2026-05-01
  &to=2026-05-31
  &type=SALE
```

---

## WebSocket Events

### Connection

```javascript
const socket = io('ws://localhost:4000', {
  extraHeaders: {
    Authorization: `Bearer ${accessToken}`
  }
});
```

### Stock Updates (Real-time)

```javascript
// Server sends when stock changes
socket.on('stock:updated', (data) => {
  console.log('Stock updated:', {
    productId: 'prod-1',
    quantity: 49,
    timestamp: '2026-05-28T10:30:00Z'
  });
});

// Client can query
socket.emit('stock:query', {
  productIds: ['prod-1', 'prod-2'],
  outletId: 'outlet-123'
}, (response) => {
  console.log(response);
});
```

### Transaction Status Updates

```javascript
// Real-time transaction status changes
socket.on('transaction:status-changed', (data) => {
  console.log('Transaction updated:', {
    transactionId: 'txn-789',
    status: 'COMPLETED',
    timestamp: '2026-05-28T10:31:00Z'
  });
});
```

### Cashier Shift Events

```javascript
socket.on('shift:started', (data) => {
  console.log('Shift started:', data);
});

socket.on('shift:ended', (data) => {
  console.log('Shift ended:', data);
});
```

### Price Updates

```javascript
socket.on('price:updated', (data) => {
  console.log('Price changed:', {
    productId: 'prod-1',
    oldPrice: 15000000,
    newPrice: 14500000
  });
});
```

---

## Offline Sync Endpoint

### Sync Queue

```http
POST /api/v1/transactions/sync
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactions": [
    {
      "id": "txn-789",
      "number": "20260528-000001",
      "items": [...],
      "totalAmount": 33000000,
      "payments": [...],
      "status": "COMPLETED",
      "completedAt": "2026-05-28T10:31:00Z"
    }
  ]
}
```

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "processed": 1,
    "failed": 0,
    "results": [
      {
        "id": "txn-789",
        "status": "SYNCED",
        "persistedId": "server-txn-789"
      }
    ]
  }
}
```

---

## Rate Limiting

### Limits

```
Public endpoints:     100 requests/minute
Authenticated:        1000 requests/minute
Login:                5 requests/minute (per IP)
```

### Headers

```http
X-RateLimit-Limit:     1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset:     1234567890
```

### Exceeded

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60
```

---

## Pagination

### Query Parameters

```
?page=1          # Page number (1-indexed)
?pageSize=20     # Items per page (1-100)
?sort=name       # Sort field
?order=asc       # Sort order (asc/desc)
```

### Response

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 150,
    "totalPages": 8,
    "hasMore": true
  }
}
```

---

## Filtering & Searching

### Query Parameters

```
?search=iphone              # Full-text search
?category=electronics       # Category filter
?priceRange=1000000-20000000   # Price range
?inStock=true               # Stock filter
?outlet=outlet-123          # Outlet filter
?status=ACTIVE              # Status filter
```

### Advanced Filtering

```json
GET /api/v1/products?filters={
  "category": "electronics",
  "priceRange": {
    "min": 1000000,
    "max": 20000000
  },
  "inStock": true
}
```

---

## Status Codes

### 2xx Success

- `200 OK` - Request successful
- `201 Created` - Resource created
- `204 No Content` - Request successful, no response body

### 4xx Client Error

- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Permission denied
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict
- `422 Unprocessable Entity` - Validation failed
- `429 Too Many Requests` - Rate limited

### 5xx Server Error

- `500 Internal Server Error` - Server error
- `503 Service Unavailable` - Maintenance

---

## API Documentation Tools

### OpenAPI/Swagger

Swagger UI available at:
```
http://localhost:4000/api/docs
```

### Thunder Client / Postman

Collection available in `docs/api-collection.json`

Import and use for testing.

---

## Summary

This API provides a complete POS system with:

✅ RESTful endpoints for all operations  
✅ JWT-based authentication  
✅ Real-time WebSocket events  
✅ Offline sync support  
✅ Comprehensive error handling  
✅ Rate limiting & security  

