# Dependency Management & Package Strategy

**Version**: 1.0.0  
**Updated**: May 2026

---

## Table of Contents

1. [Monorepo Workspace Strategy](#monorepo-workspace-strategy)
2. [Dependency Tree](#dependency-tree)
3. [Version Management](#version-management)
4. [Shared Dependencies](#shared-dependencies)
5. [Installation Strategy](#installation-strategy)
6. [Lock File Management](#lock-file-management)
7. [Upgrade Strategy](#upgrade-strategy)
8. [Security Scanning](#security-scanning)

---

## Monorepo Workspace Strategy

### NPM Workspaces Configuration

```json
// package.json (root)
{
  "name": "accurate-modern-pos",
  "private": true,
  "version": "1.0.0",
  "workspaces": [
    "apps/backend",
    "apps/frontend",
    "apps/shared"
  ],
  "engines": {
    "node": ">=20.0.0",
    "npm": ">=10.0.0"
  }
}
```

### Benefits of Monorepo Structure

✅ **Single Lock File**: Consistent versions across apps  
✅ **Hoisting**: Dependencies deduplicated to root  
✅ **Symlinks**: Local packages linked for development  
✅ **Workspace Commands**: Run scripts across packages  
✅ **Faster CI/CD**: Reduced duplication, faster installs  

### Workspace Scripts

```json
{
  "scripts": {
    // Dev
    "dev": "npm run dev --workspaces --if-present",
    "dev:backend": "npm run dev -w apps/backend",
    "dev:frontend": "npm run dev -w apps/frontend",
    
    // Build
    "build": "npm run build --workspaces --if-present",
    "build:backend": "npm run build -w apps/backend",
    "build:frontend": "npm run build -w apps/frontend",
    
    // Test
    "test": "npm run test --workspaces --if-present",
    "test:watch": "npm run test -- --watch",
    
    // Lint
    "lint": "npm run lint --workspaces --if-present",
    "lint:fix": "npm run lint -- --fix",
    
    // Database
    "prisma:generate": "npm run prisma:generate -w apps/backend",
    "prisma:migrate": "npm run prisma:migrate -w apps/backend",
    "prisma:studio": "npm run prisma:studio -w apps/backend",
    "seed": "npm run seed -w apps/backend"
  }
}
```

---

## Dependency Tree

### Root Level (No Direct Dependencies)

The root `package.json` contains **only dev dependencies** for shared tooling:

```json
{
  "devDependencies": {
    "eslint": "^9.15.0",
    "@typescript-eslint/eslint-plugin": "^8.15.0",
    "@typescript-eslint/parser": "^8.15.0",
    "typescript": "^5.6.3",
    "prettier": "^3.1.0"
  }
}
```

### Backend Dependencies

```
@pos/backend/
├── Production Dependencies
│   ├── express (HTTP framework)
│   ├── socket.io (WebSocket)
│   ├── @prisma/client (ORM client)
│   ├── zod (Validation)
│   ├── jsonwebtoken (Auth)
│   ├── bcryptjs (Hashing)
│   ├── cors (CORS middleware)
│   ├── helmet (Security headers)
│   ├── compression (Response compression)
│   ├── dotenv (Environment variables)
│   ├── pino (Logging)
│   ├── multer (File upload)
│   ├── express-rate-limit (Rate limiting)
│   └── cookie-parser (Cookie parsing)
│
└── Dev Dependencies
    ├── typescript
    ├── tsx (TS executor)
    ├── @types/* (Type definitions)
    ├── eslint
    ├── @typescript-eslint/*
    ├── vitest (Testing)
    ├── prisma (CLI & migrations)
    └── @vitest/ui (Test UI)
```

### Frontend Dependencies

```
@pos/frontend/
├── Production Dependencies
│   ├── react (UI library)
│   ├── react-dom (DOM rendering)
│   ├── react-router-dom (Routing)
│   ├── zustand (State management)
│   ├── axios (HTTP client)
│   ├── socket.io-client (WebSocket client)
│   ├── react-hook-form (Form management)
│   ├── @hookform/resolvers (Form resolvers)
│   ├── zod (Validation)
│   ├── tailwindcss (Styling)
│   ├── @radix-ui/* (Accessible components)
│   ├── lucide-react (Icons)
│   ├── recharts (Charts)
│   ├── react-to-print (Printing)
│   ├── clsx (Conditional classes)
│   ├── tailwind-merge (Merge tailwind classes)
│   └── class-variance-authority (Component variants)
│
└── Dev Dependencies
    ├── typescript
    ├── vite (Build tool)
    ├── @vitejs/plugin-react
    ├── @types/*
    ├── eslint
    ├── @typescript-eslint/*
    ├── vitest
    ├── @testing-library/react
    ├── tailwindcss
    ├── postcss
    ├── autoprefixer
    └── @vitest/ui
```

### Shared Package (Future)

```
@pos/shared/
├── Production Dependencies
│   └── zod (Shared validation schemas)
│
└── Dev Dependencies
    ├── typescript
    └── @types/*
```

---

## Version Management

### Versioning Strategy

#### Major Version (X.0.0)
- Breaking changes to API/schema
- Major architectural changes
- Incompatible database migrations

**When to bump**: Major feature release with breaking changes

#### Minor Version (0.X.0)
- New features
- Non-breaking changes
- Database migrations (backward compatible)

**When to bump**: Feature release or monthly updates

#### Patch Version (0.0.X)
- Bug fixes
- Performance improvements
- Security patches

**When to bump**: Weekly or as-needed fixes

### Dependency Version Ranges

| Pattern | Meaning | Usage |
|---------|---------|-------|
| `1.2.3` | Exact version | Critical/pinned dependencies |
| `^1.2.3` | Minor/patch updates | Most dependencies |
| `~1.2.3` | Patch updates only | Tight control |
| `1.2.*` | Patch version | Limited updates |
| `>=1.2.0` | Minimum version | Rarely used |

### Recommended Ranges

```json
{
  "dependencies": {
    "express": "^4.21.0",           // Minor updates OK
    "@prisma/client": "^5.22.0",    // Minor updates OK
    "react": "^18.3.0",             // Minor updates OK
    "zod": "^3.23.0",               // Minor updates OK
    
    // Consider pinning for stability
    "jsonwebtoken": "9.0.2",        // Exact (security-critical)
    "@prisma/cli": "5.22.0",        // Exact with @prisma/client
  },
  "devDependencies": {
    "typescript": "^5.6.0",         // Minor updates
    "eslint": "^9.15.0",            // Minor updates
    "vitest": "^2.1.0"              // Minor updates
  }
}
```

---

## Shared Dependencies

### How Hoisting Works

```
Root node_modules/
├── express/
├── react/
├── typescript/
├── zod/
└── ... (common packages)

apps/backend/node_modules/
├── @prisma/ (only if needed)
├── pino/
└── ... (backend-only packages)

apps/frontend/node_modules/
├── @radix-ui/ (only if needed)
├── recharts/
└── ... (frontend-only packages)
```

### Shared by Both Frontend & Backend

These packages are **hoisted to root**:

- `typescript` - Shared compiler
- `zod` - Shared validation
- `eslint` - Shared linting
- `prettier` - Shared formatting
- `@typescript-eslint/*` - Shared TS rules
- `vitest` - Shared test framework

### Backend-Only

- `express` - HTTP framework (backend only)
- `@prisma/client` - ORM client
- `jsonwebtoken` - JWT implementation
- `socket.io` - Real-time (server)
- `pino` - Logger
- `bcryptjs` - Password hashing

### Frontend-Only

- `react` - UI library
- `react-dom` - DOM rendering
- `react-router-dom` - Client routing
- `zustand` - State management
- `tailwindcss` - Styling
- `@radix-ui/*` - Component library
- `recharts` - Charting

---

## Installation Strategy

### Initial Setup

```bash
# Install all dependencies (hoists common packages)
npm install

# This creates:
# - root node_modules/ (shared)
# - apps/backend/node_modules/ (backend-specific)
# - apps/frontend/node_modules/ (frontend-specific)
# - package-lock.json (single lock file)
```

### Adding Dependencies

```bash
# Add to specific workspace
npm install <package> --workspace=@pos/backend
npm install <package> --workspace=@pos/frontend

# Add dev dependency
npm install <package> --save-dev --workspace=@pos/backend

# Add to shared package (future)
npm install <package> --workspace=@pos/shared
```

### Production Installation

```bash
# Install only production dependencies
npm ci --production

# This installs from package-lock.json without running scripts
```

---

## Lock File Management

### package-lock.json

**Location**: Root only (monorepo)

```json
{
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "accurate-modern-pos",
      "version": "1.0.0",
      "workspaces": ["apps/backend", "apps/frontend", "apps/shared"]
    },
    "node_modules/express": {
      "version": "4.21.1",
      "resolved": "https://registry.npmjs.org/express/-/express-4.21.1.tgz"
    }
  }
}
```

### Lock File Best Practices

✅ **Commit to Git**: Ensures reproducible installs  
✅ **Never Modify Manually**: Let npm handle it  
✅ **Use `npm ci`**: Install from lock in CI/CD  
✅ **Use `npm install`**: Local development  

---

## Upgrade Strategy

### Update Schedule

- **Weekly**: Check for patch updates
- **Monthly**: Review minor updates
- **Quarterly**: Major version review

### Upgrade Process

#### 1. Check for Updates

```bash
# View available updates
npm outdated

# Output:
# Package        Current  Wanted  Latest  Location
# express        4.21.0   4.21.1  4.21.1  @pos/backend
# react          18.3.0   18.3.1  18.3.1  @pos/frontend
```

#### 2. Update Specific Package

```bash
# Patch update (4.21.0 → 4.21.1)
npm update express --workspace=@pos/backend

# Minor update (4.21.1 → 4.x.x, within caret range)
npm update

# Major update (need to modify package.json)
npm install express@5 --workspace=@pos/backend
```

#### 3. Test After Update

```bash
# Run tests
npm run test

# Run lint
npm run lint

# Test in browser
npm run dev
```

#### 4. Commit Changes

```bash
git add package-lock.json apps/*/package.json
git commit -m "chore: update dependencies"
```

### Managing Breaking Changes

```bash
# 1. Check changelog
npm view <package> changelog

# 2. Create feature branch
git checkout -b chore/update-<package>

# 3. Install new version
npm install <package>@latest --workspace=@pos/backend

# 4. Fix breaking changes
# Update code as needed

# 5. Test thoroughly
npm run test
npm run build

# 6. Commit & create PR
git push origin chore/update-<package>
```

---

## Security Scanning

### NPM Audit

```bash
# Scan for vulnerabilities
npm audit

# Output:
# found 5 vulnerabilities (2 moderate, 3 high)

# Fix vulnerabilities
npm audit fix

# Fix with breaking changes (be careful)
npm audit fix --force
```

### Snyk Integration (Optional)

```bash
# Install Snyk CLI
npm install -g snyk

# Scan project
snyk test

# Monitor for new vulnerabilities
snyk monitor
```

### CI/CD Scanning

```yaml
# GitHub Actions example
- name: Audit dependencies
  run: npm audit --audit-level=moderate
  
- name: Scan with Snyk
  run: snyk test
```

### Dependency Pruning

```bash
# List unused dependencies
npm prune

# Remove unused packages
npm prune --production
```

---

## Troubleshooting

### Issue: Different Versions Installed

**Symptom**: One app uses v4, another uses v5

**Solution**:
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Verify
npm list express
```

### Issue: Workspace Not Found

**Symptom**: `ERR! Workspace not found`

**Solution**:
```bash
# Check workspaces defined
npm config get workspaces

# Verify package.json name
# Should be @pos/backend, not @pos-backend
```

### Issue: Slow Install

**Symptom**: `npm install` takes 10+ minutes

**Solution**:
```bash
# Clear cache
npm cache clean --force

# Use faster registry
npm config set registry https://registry.npmjs.org/

# Install with ci
npm ci  # Faster than npm install
```

---

## Summary

### Monorepo Benefits

✅ Single source of truth for dependencies  
✅ Consistent versions across all apps  
✅ Easier to maintain and update  
✅ Better code sharing  
✅ Simplified CI/CD  

### Key Practices

✅ Use `npm install` for local dev  
✅ Use `npm ci` for CI/CD  
✅ Commit `package-lock.json`  
✅ Regular security audits  
✅ Plan upgrades carefully  

### Commands Reference

```bash
# Development
npm install                              # Install all
npm run dev                             # Start all apps
npm run dev:backend                     # Start backend only
npm run test                            # Run all tests

# Production
npm ci --production                     # Clean install (prod only)
npm run build                           # Build all
npm run build:backend                   # Build backend only

# Maintenance
npm outdated                            # Check for updates
npm audit                               # Security scan
npm audit fix                           # Fix vulnerabilities
npm update --depth 3                    # Deep update
```

