# Accurate Modern POS

Monorepo aplikasi POS modern berbasis React + Vite + TypeScript, Node.js + Express + TypeScript, PostgreSQL, Prisma, JWT auth, Zustand, TailwindCSS, Socket.io, Docker, dan seed data.

## Struktur

```txt
apps/
  backend/   REST API, Prisma, Socket.io, auth, RBAC, upload, seed
  frontend/  React POS dashboard, protected routes, Zustand, Tailwind UI
docker-compose.yml
```

## Command Step-by-Step Dari Nol

```bash
npm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
docker compose up -d postgres
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:4000/api/health  
PostgreSQL: localhost:5433

## Akun Testing

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@pos.test | password123 |
| Supervisor | supervisor@pos.test | password123 |
| Kasir | cashier@pos.test | password123 |

## Docker

```bash
docker compose up --build
```

Frontend: http://localhost:5173  
Backend: http://localhost:4000

## Modul Backend

- `interfaces/http`: routes, controllers, middleware
- `application/services`: business logic
- `infrastructure/repositories`: data access Prisma
- `domain`: constants dan tipe domain
- `shared`: env, logger, errors, prisma, socket

## Modul Frontend

- `pages`: Login, Dashboard, Products, POS, Transactions, Reports
- `components`: layout, reusable UI, data table, modal, skeleton
- `stores`: Zustand auth, cart, theme
- `services`: Axios API client
- `routes`: protected route + router config

## Catatan Produksi

- Ganti `JWT_SECRET`, `JWT_REFRESH_SECRET`, dan credential database.
- Jalankan migration di pipeline deployment.
- Simpan upload produk ke object storage untuk production.
- Tambahkan backup terjadwal PostgreSQL dan observability terpusat.
