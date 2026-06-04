# Development Setup Guide

**Version**: 1.0.0  
**Last Updated**: May 2026

---

## Prerequisites

### System Requirements

- **Node.js**: >= 20.0.0 (LTS)
- **npm**: >= 10.0.0
- **Docker**: Latest (optional, for containerized DB)
- **Git**: Latest
- **Code Editor**: VS Code recommended

### Verify Installation

```bash
node --version      # Should be v20.x.x or higher
npm --version       # Should be 10.x.x or higher
git --version       # Should be 2.x.x or higher
docker --version    # Optional
```

---

## Installation Steps

### 1. Clone Repository

```bash
git clone https://github.com/your-org/pos.git
cd pos
```

### 2. Install Dependencies

```bash
# Install all monorepo dependencies
npm install

# This will:
# - Install root devDependencies
# - Install backend dependencies
# - Install frontend dependencies
# - Create hoisted node_modules at root
# - Generate prisma client
```

### 3. Environment Setup

#### Backend Environment

```bash
# Copy example env file
cp apps/backend/.env.example apps/backend/.env

# Edit and configure
# apps/backend/.env
NODE_ENV=development
PORT=4000
LOG_LEVEL=debug

# Database (local PostgreSQL)
DATABASE_URL=postgresql://posuser:pospassword@localhost:5433/posdb

# JWT Secrets
JWT_SECRET=dev-access-secret-123
JWT_REFRESH_SECRET=dev-refresh-secret-456
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:5173

# Optional: AWS S3, Redis, etc.
```

#### Frontend Environment

```bash
# Copy example env file
cp apps/frontend/.env.example apps/frontend/.env

# Edit and configure
# apps/frontend/.env
VITE_API_BASE_URL=http://localhost:4000
VITE_SOCKET_URL=ws://localhost:4000
VITE_ENVIRONMENT=development
VITE_LOG_LEVEL=debug
```

### 4. Database Setup

#### Option A: Using Docker (Recommended)

```bash
# Start PostgreSQL & Redis in Docker
docker-compose up -d postgres redis

# Verify services running
docker ps

# Should show:
# pos_postgres (port 5433)
# pos_redis (port 6379, optional)
```

#### Option B: Local PostgreSQL

```bash
# Install PostgreSQL locally
# macOS: brew install postgresql@16
# Windows: Download from postgresql.org
# Linux: sudo apt-get install postgresql

# Create database
createdb posdb

# Create user
createuser posuser

# Set password
psql posdb -c "ALTER USER posuser WITH PASSWORD 'pospassword';"

# Grant privileges
psql posdb -c "GRANT ALL PRIVILEGES ON DATABASE posdb TO posuser;"
```

### 5. Prisma Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (optional)
npm run seed
```

### 6. Start Development Servers

#### Terminal 1: Backend

```bash
npm run dev:backend

# Output:
# ✓ tsx watching dist
# [pino] Level: 30
# Server running on port 4000
# Database connected ✓
```

#### Terminal 2: Frontend

```bash
npm run dev:frontend

# Output:
# ✓ vite v5.4.11 dev server running at:
# > Local: http://localhost:5173/
# > Network: http://192.168.1.x:5173/
```

#### Terminal 3: Prisma Studio (Optional)

```bash
npm run prisma:studio

# Opens: http://localhost:5555
# Visual database explorer
```

---

## Verification

### Test Backend

```bash
# Check health endpoint
curl http://localhost:4000/health

# Expected response:
# {"status":"ok","timestamp":"2026-05-28T10:00:00Z"}
```

### Test Frontend

Open browser and navigate to:
```
http://localhost:5173
```

Should see login page without errors.

### Check Logs

```bash
# Backend logs (in Terminal 1)
# Look for: "Server running on port 4000"

# Frontend logs (in Terminal 2)
# Look for: "Local: http://localhost:5173/"
```

---

## Common Issues & Solutions

### Issue: Port Already in Use

**Error**: `EADDRINUSE: address already in use :::4000`

**Solution**:
```bash
# Kill process on port 4000
lsof -i :4000
kill -9 <PID>

# Or change port in .env
PORT=4001
```

### Issue: Database Connection Failed

**Error**: `Error connecting to @prisma/client database`

**Solution**:
```bash
# Verify PostgreSQL is running
docker ps | grep postgres

# Or check local PostgreSQL
pg_isready -h localhost -p 5432

# Verify DATABASE_URL in .env is correct
# Format: postgresql://user:password@host:port/database
```

### Issue: Prisma Client Not Found

**Error**: `Cannot find module '@prisma/client'`

**Solution**:
```bash
# Regenerate Prisma client
npm run prisma:generate

# Or reinstall
npm install
```

### Issue: Port 5173 Not Accessible

**Error**: `ERR_CONNECTION_REFUSED`

**Solution**:
```bash
# Check if frontend dev server is running
curl http://localhost:5173

# Restart frontend
npm run dev:frontend

# Check firewall/antivirus isn't blocking
```

### Issue: CORS Errors in Console

**Error**: `Access to XMLHttpRequest ... CORS policy: No 'Access-Control-Allow-Origin'`

**Solution**:
```bash
# Verify CORS_ORIGIN in backend .env
CORS_ORIGIN=http://localhost:5173

# Restart backend
npm run dev:backend

# Clear browser cache
# Or use Incognito mode
```

---

## Development Workflow

### Making Changes

#### Backend Changes

1. Edit files in `apps/backend/src/`
2. Changes auto-reload (tsx watch)
3. Check backend logs for errors
4. Test via API client (Postman, curl, etc.)

#### Frontend Changes

1. Edit files in `apps/frontend/src/`
2. Browser hot-reloads automatically
3. Check browser console for errors
4. Verify in browser

#### Database Schema Changes

```bash
# 1. Edit apps/backend/prisma/schema.prisma
# 2. Create migration
npm run prisma:migrate

# 3. Name your migration (e.g., "add_cashier_shift")
# 4. Review generated SQL
# 5. Migration applied automatically
# 6. Prisma client regenerated
```

### Running Tests

```bash
# Run all tests
npm run test

# Run in watch mode
npm run test:watch

# Run specific test file
npm run test -- auth.service.spec.ts

# Run with coverage
npm run test -- --coverage
```

### Code Quality

```bash
# Check code style
npm run lint

# Fix style issues automatically
npm run lint:fix

# Format code with Prettier
npm run format

# Type check
npm run type-check
```

### Debugging

#### VS Code Debugging

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Backend",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/tsx/dist/cli.mjs",
      "args": ["watch", "apps/backend/src/server.ts"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    },
    {
      "name": "Debug Frontend",
      "type": "chrome",
      "request": "launch",
      "url": "http://localhost:5173",
      "webRoot": "${workspaceFolder}/apps/frontend",
      "sourcemap": true
    }
  ]
}
```

#### Browser DevTools

- **Backend**: Use API client or cURL with verbose logging
- **Frontend**: F12 → Elements, Console, Network, Sources tabs

#### Database Debugging

```bash
# Prisma Studio (visual database explorer)
npm run prisma:studio

# Then open http://localhost:5555
```

---

## Git Workflow

### Branch Naming

```
feature/<feature-name>          # New features
fix/<bug-description>           # Bug fixes
chore/<task-description>        # Maintenance
docs/<documentation-topic>      # Documentation
refactor/<component-name>       # Code refactoring
```

### Commit Messages

```
feat: Add barcode scanner support
fix: Resolve cart calculation bug
docs: Update installation guide
chore: Update dependencies
refactor: Simplify payment logic
test: Add cart store tests
```

### Making a Commit

```bash
# 1. Check changes
git status
git diff

# 2. Stage changes
git add apps/backend/src/app.ts
git add apps/frontend/src/components/

# 3. Commit
git commit -m "feat: Add transaction hold feature"

# 4. Push
git push origin feature/transaction-hold

# 5. Create pull request on GitHub
```

---

## Build & Deployment

### Build for Production

```bash
# Build all apps
npm run build

# Output:
# apps/backend/dist/    (compiled JS)
# apps/frontend/dist/   (optimized bundle)
```

### Docker Build Locally

```bash
# Build backend image
docker build -t pos-backend:local -f apps/backend/Dockerfile .

# Build frontend image
docker build -t pos-frontend:local -f apps/frontend/Dockerfile .

# Run with Docker Compose
docker-compose up -d
```

### Environment Comparison

| Environment | NODE_ENV | Log Level | API URL |
|------------|----------|-----------|---------|
| Development | development | debug | http://localhost:4000 |
| Staging | staging | info | https://staging-api.pos.com |
| Production | production | warn | https://api.pos.com |

---

## Performance Tips

### Frontend

```bash
# Enable source maps (dev only)
VITE_SOURCE_MAP=true npm run dev:frontend

# Build analysis
npm run build -- --analyze

# Check bundle size
npm run build && du -sh apps/frontend/dist/
```

### Backend

```bash
# Enable profiling
NODE_OPTIONS=--prof npm run dev:backend

# Check memory usage
npm run dev:backend > /dev/null &
watch -n 1 "ps -p $! -o rss="
```

### Database

```bash
# Check slow queries in logs
# Look for duration > 100ms in pino logs

# Analyze query performance
npm run prisma:studio
# Then use the database profiler
```

---

## IDE Setup (VS Code)

### Recommended Extensions

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "prisma.prisma",
    "dsznajder.es7-react-js-snippets",
    "bradlc.vscode-tailwindcss",
    "ms-vscode.makefile-tools",
    "Thunder Client.thunder-client",
    "eamodio.gitlens"
  ]
}
```

### VS Code Settings

Create `.vscode/settings.json`:

```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  }
}
```

---

## Quick Reference Commands

### Development

```bash
npm install                 # Install dependencies
npm run dev                 # Start all dev servers
npm run dev:backend        # Start backend only
npm run dev:frontend       # Start frontend only
npm run prisma:studio      # Open database UI
```

### Testing & Quality

```bash
npm run test               # Run all tests
npm run test:watch        # Watch mode
npm run lint              # Check code style
npm run lint:fix          # Fix style issues
npm run type-check        # TypeScript check
```

### Database

```bash
npm run prisma:generate   # Generate Prisma client
npm run prisma:migrate    # Create migration
npm run seed              # Seed database
```

### Build & Deploy

```bash
npm run build             # Build all
npm run build:backend     # Build backend
npm run build:frontend    # Build frontend
```

### Docker

```bash
docker-compose up -d      # Start services
docker-compose down       # Stop services
docker-compose logs -f    # View logs
```

---

## Documentation

### API Documentation

API docs will be generated at:
- http://localhost:4000/api/docs (Swagger UI)
- Requires API documentation setup

### Database Schema

View schema:
```bash
npm run prisma:studio
```

### Code Comments

Inline code documentation follows JSDoc format:
```typescript
/**
 * Calculates transaction total
 * @param items Cart items
 * @param taxRate Tax rate as decimal (0.1 = 10%)
 * @returns Total amount
 */
function calculateTotal(items: CartItem[], taxRate: number): number {
  // Implementation
}
```

---

## Next Steps

After setup:

1. ✅ Explore codebase: `apps/backend/src/`, `apps/frontend/src/`
2. ✅ Read ARCHITECTURE.md for system design
3. ✅ Review current API endpoints in backend
4. ✅ Understand database schema in Prisma Studio
5. ✅ Test API calls with Thunder Client or Postman
6. ✅ Start making changes and commit code

---

## Support

### Common Questions

**Q: How do I add a new API endpoint?**  
A: Create controller in `apps/backend/src/interfaces/http/controllers/`, add route in `routes/`, and implement service in `apps/backend/src/application/services/`

**Q: How do I add a new React component?**  
A: Create in `apps/frontend/src/components/` or `src/features/<feature>/components/`

**Q: How do I update database schema?**  
A: Edit `apps/backend/prisma/schema.prisma`, then run `npm run prisma:migrate`

**Q: How do I access the database directly?**  
A: Run `npm run prisma:studio` to open visual explorer

---

## Troubleshooting Resources

- **Backend Issues**: Check `apps/backend/.env` and docker logs
- **Frontend Issues**: Check browser console and network tab
- **Database Issues**: Run `npm run prisma:studio`
- **Dependency Issues**: Run `npm install` and `npm run prisma:generate`

