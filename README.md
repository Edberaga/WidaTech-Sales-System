# WidaTech Invoice Module

Senior Backend Engineer (MERN Stack) technical challenge — a three-section invoice management module with a repository-pattern backend, Next.js frontend, and live-polling revenue dashboard.

---

## Contents

1. [Quick start](#quick-start)
2. [Tech stack &amp; why](#tech-stack--why)
3. [Architecture](#architecture)
4. [Data model](#data-model)
5. [API reference](#api-reference)
6. [Testing](#testing)
7. [Assumptions](#assumptions)
8. [What I&#39;d do with more time](#what-id-do-with-more-time)

---

## Quick start

Prerequisites: **Node.js ≥ 22 LTS**, **Docker Desktop**, **npm ≥ 10**.

> **Run every command below from the repo root (`Code/`).** Both `docker-compose.yml` and the workspace `package.json` live there

```bash
# 1. Install all workspace dependencies (both frontend/ and backend/)
npm install

# 2. Start MySQL 8
docker compose up -d

# 3. Copy env files
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# 4. Build the shared package (zod schemas / branded IDs)
npm --workspace @widatech/shared run build

# 5. Run Prisma migration + seed
npm --workspace @widatech/backend run db:migrate
npm --workspace @widatech/backend run db:seed

# 6. Start both dev servers
npm run dev
```

- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend: [http://localhost:3001](http://localhost:3001) (health: `/health`)
- MySQL: `localhost:3306` (user `widatech` / password `widatech` / database `widatech`)

The seed script creates **20 products** (with Unsplash images) and **250 invoices** with **~770 line items** spread across the last 6 months.

---

## Tech stack & why

| Layer         | Choice                                                                  | Rationale                                                                                                                                                     |
| ------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo      | **Turborepo** + npm workspaces                                          | Parallel task running + local caching without complex config. Three workspaces:`frontend`, `backend`, `packages/shared`.                                      |
| Frontend      | **Next.js 16 (App Router)** + TypeScript                                | Current stable.`create-next-app@latest` pulled 16; its breaking changes are minor for this scope.                                                             |
| Styling       | **Tailwind CSS v4** + **shadcn/ui** (base-ui)                           | Tailwind v4 ships with Next 16. shadcn gives component primitives you own (copied, not installed as an npm dep) — easy to tweak.                              |
| Forms         | **react-hook-form** + **zod** (shared FE/BE)                            | RHF for ergonomic uncontrolled forms, zod for one source of truth on validation. Schemas live in `@widatech/shared`, imported by both sides.                  |
| Data fetching | **@tanstack/react-query**                                               | Required by the PDF.`useInfiniteQuery` powers the invoice list, `useQuery` with `refetchInterval: 15_000` powers the live dashboard polling.                  |
| Chart         | **lightweight-charts** (TradingView)                                    | Built-in pan/zoom/real-time scroll behavior. Zero work to get the PDF's "pan, zoom, auto-scroll on new data" requirement.                                     |
| Backend       | **Express** + TypeScript + **tsx** (dev)                                | Express because the role is MERN.`tsx` for zero-config TS execution in dev — no need for `ts-node`/`nodemon` combo.                                           |
| ORM           | **Prisma** + MySQL 8                                                    | Best-in-class TS ORM for SQL. Type-safe queries, migrations, raw SQL escape-hatch for the revenue aggregation.                                                |
| Testing       | **Vitest** + **Supertest** + **React Testing Library** + **Playwright** | Vitest for unit tests on both sides (shares config with Vite/Next). Supertest for backend API. RTL for the form. Playwright for real end-to-end verification. |
| Tooling       | ESLint 9 (flat config), Prettier, Husky, lint-staged, GitHub Actions    | Standard professional setup. Pre-commit hook formats staged files; CI runs lint + typecheck + test on every push and PR.                                      |

---

## Architecture

**Backend layering** — routes → domain interfaces → infrastructure adapters. The routes layer knows only about `IProductRepository` / `IInvoiceRepository`; it never imports Prisma types directly. The adapter layer maps Prisma rows to domain entities (Decimal → number, string → branded ID).

**Why the repository pattern for a single-DB submission?** Three practical benefits even at this scope:

1. **Tests are fast.** Route-level Supertest suites use fake repositories with zero DB setup (see [backend/tests/invoices.test.ts](backend/tests/invoices.test.ts)). 12 invoice tests run in ~40ms.
2. **Honest boundaries.** The JD calls out "SQL and NoSQL". If I choose to ship the `/backend-mern` sibling (Phase 6.5), it's a mirror implementation of the same interfaces — not a from-scratch rewrite.
3. **Compiler-enforced contracts.** Adding a method to `IInvoiceRepository` forces both adapters to implement it or fail typecheck.

**Monolith with module boundaries** — products, invoices, and analytics are logically separate but live in the same process. If this grew to microservices, invoice creation would split first (write path with transactions) and revenue aggregation second (read-heavy, eventually cacheable). Module files are organized so that split wouldn't require rewriting business logic, only the transport.

**Polling over WebSocket for the dashboard** — the PDF says "auto-scroll when new data is pushed". WebSocket/SSE gives you push but adds infrastructure (long-lived connections, backpressure, reconnect logic) and barely changes the UX at this scale. 15s polling via `refetchInterval` hits the requirement and scales horizontally without sticky sessions. At 1000+ concurrent users or sub-second latency targets, SSE would be the upgrade path.

**Cursor pagination over offset** — MySQL offset pagination degrades at depth (scans skipped rows). Cursor pagination stays O(log n) at any depth and is stable under concurrent inserts (no duplicate rows when new records arrive between requests).

---

## Data model

```mermaid
erDiagram
  Product ||--o{ InvoiceItem : "is priced on"
  Invoice ||--o{ InvoiceItem : "contains"

  Product {
    string id PK "uuid"
    string name
    string imageUrl
    int stock
    Decimal price "14,2"
    DateTime createdAt
    DateTime updatedAt
  }

  Invoice {
    string id PK "uuid"
    DateTime date "indexed"
    string customerName
    string salespersonName
    string notes "nullable"
    Decimal totalAmount "16,2"
    DateTime createdAt "indexed"
    DateTime updatedAt
  }

  InvoiceItem {
    string id PK "uuid"
    string invoiceId FK
    string productId FK
    int quantity
    Decimal unitPrice "14,2"
    DateTime createdAt
  }
```

- UUIDs (v4) for all primary keys — universal, safe to expose in URLs, zero coordination.
- `Decimal(14,2)` for money — integer cents would work for single currency but Decimal keeps multi-currency options open.
- Indexes on `Invoice.date` and `Invoice.createdAt` because the feed pages and the revenue bucketing both scan these.
- `ON DELETE CASCADE` from `Invoice` to `InvoiceItem` — items don't exist without their parent invoice.

---

## API reference

All endpoints return the envelope `{ ok: boolean, data?, error?, code? }`.

| Method | Path                    | Query / Body                                        | Returns                                         |
| ------ | ----------------------- | --------------------------------------------------- | ----------------------------------------------- |
| `GET`  | `/health`               | —                                                   | `{ ok, service, timestamp }`                    |
| `GET`  | `/api/products`         | `?q=<search>&limit=<1..50>`                         | `Product[]` (empty array if no `q`)             |
| `GET`  | `/api/invoices`         | `?cursor=<uuid>&limit=<1..50>`                      | `{ data: Invoice[], nextCursor: uuid \| null }` |
| `POST` | `/api/invoices`         | `CreateInvoiceInput` (see schema)                   | `Invoice` (201 Created)                         |
| `GET`  | `/api/invoices/revenue` | `?granularity=day\|week\|month&from=<iso>&to=<iso>` | `RevenueBucket[]`                               |

All schemas are declared once in [`@widatech/shared`](packages/shared/src/schemas.ts) and validated on both sides — the frontend form uses the same `CreateInvoiceInputSchema` as the backend route.

**Error contract:** zod validation failures → `400 { ok: false, error: <flattened> }`. Domain `NotFoundError` → `404 { ok: false, error, code: 'NOT_FOUND' }`. Unhandled → `500 { ok: false, error: 'Internal server error' }`.

---

## Testing

```bash
npm run test          # all workspaces via Turbo
npm run typecheck     # strict TS across all workspaces
npm run lint          # ESLint across all workspaces
```

Current coverage:

| Workspace                     | Suite                                        | Count    |
| ----------------------------- | -------------------------------------------- | -------- |
| `@widatech/backend`           | Vitest + Supertest against fake repositories | 17 tests |
| `@widatech/frontend`          | Vitest + RTL (InvoiceForm)                   | 2+ tests |
| Playwright scripts in `/tmp/` | End-to-end browser flows                     | 3 flows  |

Why fake repositories instead of an integration DB for backend tests? Fast feedback loop (tests run in <1s), no Docker dependency for CI, and the unit-level SQL correctness is caught by the typecheck + the one-time manual curl verification per phase. For a production codebase I'd add a testcontainers-based integration layer in CI.

Playwright scripts cover:

- Invoice form end-to-end (fill → submit → DB row)
- Invoice list infinite scroll (scroll → new network calls → card count grows)
- Dashboard chart (render → tab switching per granularity → pan interaction)

---

## Assumptions

The PDF had a few ambiguous points. Here's what I chose and why:

| Area            | Choice                                                      | Reasoning                                                                                                                                           |
| --------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database        | MySQL 8 (PDF allows MySQL/PostgreSQL)                       | Less common submission than Postgres; exercises `DATE_FORMAT` for the chart.                                                                        |
| Lazy loading    | IntersectionObserver infinite scroll (not numbered pages)   | Matches the PDF's "lazy loading" phrasing more naturally than pagination controls.                                                                  |
| Real-time chart | 15s polling, not WebSocket                                  | Scope-appropriate; scaling path documented above. Auto-scrolls only when user has not manually panned; otherwise a "Jump to latest" button appears. |
| Products        | Seeded into DB, not hardcoded JSON                          | Gives the autocomplete a real network round-trip to demonstrate.                                                                                    |
| Authentication  | Out of scope                                                | PDF does not require it. Would add Passport + JWT cookies for a production version.                                                                 |
| Currency        | IDR default,`formatCurrency()` util is locale-parameterized | Indonesia context; swap via `formatCurrency(amount, 'en-US', 'USD')`.                                                                               |
| Deployment      | Local-only via docker-compose                               | PDF does not require hosted deployment.                                                                                                             |
| API style       | REST                                                        | GraphQL noted as a scaling option; not worth the extra surface area at this scope.                                                                  |

---

## What I'd do with more time

1. **Ship `/backend-mern`** (the planned sibling workspace with Express + Mongoose) to directly demonstrate the JD's "SQL and NoSQL" line. The domain interfaces are already designed to accept a second adapter — it's roughly 2 hours of adapter work and a mirrored docker service.
2. **Real-time chart via SSE.** Replace 15s polling with Server-Sent Events pushing new buckets. Backend would emit on `Invoice.create`; frontend would splice the incoming bucket into the chart series incrementally.
3. **Integration tests against a test MySQL via testcontainers.** Would give high confidence in the raw SQL bucketing (currently only manual-verified).
4. **Observability.** Pino → OpenTelemetry exporter → local Grafana Tempo for traces. Already have pino installed; wiring is mechanical.
5. **Auth.** JWT over httpOnly cookies, session store in Redis, `@widatech/shared` extended with user schemas.
6. **A/B the chart library.** lightweight-charts is optimized for financial data; ApexCharts or ECharts may give better UX for business dashboards (tooltips, legends, series toggles).
7. **CI hardening.** Currently CI runs lint/typecheck/test. Would add: bundle-size check, Prisma migration diff check (no drift), and Playwright smoke against the built app on every PR.

---
