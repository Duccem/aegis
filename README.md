# Aegis

**Aegis** is a SaaS email security platform that enables companies to connect their enterprise mail workspaces and tenants (**Microsoft 365** and **Google Workspace**) to continuously monitor mailboxes, detect email-borne threats (phishing, impersonation, BEC, spoofing, malware, lookalike domains, and more), block attacks, and automate post-detection response actions.

---

## How It Works

1. **Connect Enterprise Tenants** — Organizations link their Microsoft 365 or Google Workspace tenant via provider consent/OAuth and select the mailboxes to monitor.
2. **Monitor Mailboxes** — Aegis subscribes to incoming mail activity and ingests messages and thread metadata for asynchronous analysis.
3. **Run Multi-Level Threat Detection** — Every message passes through a layered filtering pipeline that discards obvious threats and noisy bulk mail early before running deeper AI inspection.
4. **Block & Remediate** — Detected threats are grouped into incidents, scored with explainable signals, and handled through configurable company response policies (either automatically or awaiting administrator approval).
5. **Notify & Track** — Security teams receive alerts across configured channels and review incident timelines, detection evidence, and analyst feedback.

---

## Multi-Level Threat Detection Pipeline

Aegis evaluates messages through progressive filtering levels. Each stage can short-circuit the pipeline when it identifies an obvious threat, an allowlisted sender, or non-threat noise—reducing latency and reserving LLM analysis for messages that genuinely require deeper semantic inspection.

```mermaid
flowchart LR
    A["Incoming Message"] --> B["Level 1: Metadata, Rules & Threat Intel"]
    B -->|Allowlisted / Known threat| R["Verdict & Action"]
    B --> C["Level 2: Spam & Marketing Filter"]
    C -->|Spam / Bulk / Noise| R
    C --> D["Level 3: AI Content Analysis"]
    D --> R
```

### Level 1 — Metadata, Headers & Common Issues
Inspects message and thread metadata along with deterministic security checks to identify known issues early:
- **Ingestion & Tenant Lists** (`ingest`, `sender_lists`): Evaluates tenant-specific allowlists and blocklists (domains, URLs, IPs, hashes, emails).
- **Threat Intelligence** (`threat_intel`): Matches indicators against external and internal threat feeds.
- **Email Authentication** (`authentication`): Verifies SPF, DKIM, and DMARC results.
- **Heuristics & Behavioral Baselines** (`heuristics`, `behavior`): Flags lookalike domains, spoofing signals, first-time senders, and anomalies relative to sender baselines.
- **Custom Detection Rules** (`rules`): Applies global and tenant-specific weighted rule trees.

### Level 2 — Spam & Marketing Filtering
Separates legitimate security risks from everyday inbox noise by classifying message categories (e.g., `marketing`, `newsletter`, `notification`, `spam`, `transactional`, `business`) and stopping low-risk bulk mail before expensive content inspection.

### Level 3 — AI Content Analysis (`llm`)
For messages that pass earlier filters, Aegis uses Large Language Models (LLMs) to inspect message content and context to determine:
- Threat intent and type (e.g., `phishing`, `bec`, `vendor_compromise`, `spoofing`, `malware`, `data_exfiltration`)
- Verdict (`clean`, `suspicious`, `malicious`, `spam`, `unknown`) and overall risk score (`0–100`)
- Confidence score and human-readable **reasoning** surfaced alongside earlier detection signals for security analysts

All classifications are recorded in an auditable log including provider, model, prompt version, latency, token usage, and cost.

---

## Blocking, Remediation & Incident Response

When a threat is detected, Aegis groups related copies across mailboxes into a single **incident** and evaluates tenant-defined **response policies** by priority:

- **Remediation Actions**: `quarantine`, `delete`, `block_sender`, `release`, and `restore`—executed as idempotent background jobs.
- **Human-in-the-Loop Approval**: Policies can execute actions automatically or place them in `awaiting_approval` for administrator review.
- **Notifications**: Configurable alerts via email, Microsoft Teams, Slack, or webhooks.
- **User Reporting**: Tracks employee-reported emails to measure false negatives and continuously improve detection.

---

## Current Status & Roadmap

Aegis is actively under development. Microsoft 365 tenant integration is the first implemented provider, and the core domain model, database schema, background job infrastructure, and dashboard foundation are already in place.

### Planned / Future Roadmap
- **Google Workspace full connector**: Complete the Gmail/Workspace provider integration alongside Microsoft 365 (already modeled in the schema and auth configuration).
- **More Platform Integrations**: Expand monitoring and protection beyond email providers to additional workplace and communication platforms.
- **Security Training Campaigns & Phishing Simulations**: Launch simulated phishing campaigns (link, credential harvest, attachment, and reply/BEC vectors), track target responses without storing sensitive inputs, and automatically assign targeted training modules when employees fail simulations or are impacted by real incidents.
- **Per-Member Security Posture Tracking**: Continuously monitor the risk score and security status of every member across the mail tenant, recommend tailored training, and measure risk reduction over time.

---

## Architecture & Tech Stack

Aegis is a TypeScript monorepo managed with **Turborepo** and **pnpm**, organized around Domain-Driven Design (DDD) principles.

| Layer | Technologies |
| --- | --- |
| **Frontend** (`apps/web`) | React, TanStack Router, TanStack Form, TailwindCSS v4, Vite, shadcn/ui |
| **Backend** (`apps/server`) | Node.js, Express 5, TypeScript, Zod |
| **Authentication** | Better Auth (organizations & role-based permissions) |
| **Database** | PostgreSQL 18, Drizzle ORM |
| **Background Jobs & Events** | BullMQ, Redis 8, ioredis |
| **Configuration** | Varlock (schema-validated env vars & codegen) |
| **Build & Monorepo** | Turborepo, pnpm |

### Repository Structure

```text
aegis/
├── apps/
│   ├── web/                    # Dashboard client (React + TanStack Router)
│   └── server/                 # Express HTTP API, BullMQ workers & cron scheduler
├── packages/
│   ├── aegis/                  # Core DDD bounded contexts (tenant, subscription, shared)
│   ├── auth/                   # Better Auth configuration & access control
│   ├── config/                 # Shared TypeScript & tooling configs
│   ├── db/                     # Drizzle ORM schema, migrations & repository adapters
│   ├── dependency-injection/   # DI container (@aegis/di)
│   ├── domain/                 # Shared DDD building blocks (entities, events, criteria, results)
│   ├── jobs/                   # BullMQ event bus, event router & cron scheduler wrappers
│   └── ui/                     # Shared shadcn/ui components, styles & themes
├── docker/                     # Docker Compose configs for local dev & services
└── docs/                       # Architecture and domain documentation
```

### Further Documentation
- [About Aegis](docs/about.md)
- [Architecture Overview](docs/architecture.md)
- [Authentication](docs/auth.md)
- [Database & Schema](docs/database.md)
- [Background Jobs & Queues](docs/jobs.md)
- [Validation](docs/validation.md)
- [Domain Framework](docs/domain/index.md)

---

## Getting Started

### Prerequisites
- **Node.js** (LTS)
- **pnpm** (`11.5.1` — see `packageManager` in `package.json`)
- **Docker** (recommended for PostgreSQL and Redis)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Start Local Infrastructure (PostgreSQL & Redis)

Start PostgreSQL, Redis, pgAdmin, and Redis Insight using the local development compose file:

```bash
docker compose -f docker/docker-compose.dev.yml up -d
```

| Service | Default Port |
| --- | --- |
| PostgreSQL 18 | `5432` |
| Redis 8 | `6379` |
| pgAdmin | `8080` |
| Redis Insight | `5540` |

### 3. Configure Environment Variables

Each app owns its environment schema in `.env.schema` managed by [Varlock](https://varlock.dev/guides/monorepos/):
- `apps/server/.env.schema` — Port, `NODE_ENV`, `ROLE`, `DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGIN`, Microsoft & Google OAuth credentials.
- `apps/web/.env.schema` — `NODE_ENV`, `VITE_SERVER_URL`.
- `packages/db/.env.schema` — Picks `NODE_ENV` and `DATABASE_*` from `apps/server`.

Create ignored `.env` files matching each schema (e.g., `apps/server/.env` and `apps/web/.env`), and keep secrets out of source control.

After modifying any `.env.schema`, regenerate typed `ENV` accessors:

```bash
pnpm run env:generate
```

> **Note:** `env:generate` only generates TypeScript files; run standalone Node/Bun tools that use Varlock from their owning app directory so they load the appropriate schema and env files. Bun's automatic env loading is disabled in `bunfig.toml`.

### 4. Apply Database Schema

Push the Drizzle schema (or run migrations) against your PostgreSQL database:

```bash
pnpm run db:push
# or
pnpm run db:migrate
```

### 5. Run the Development Environment

```bash
pnpm run dev
```

- **Web dashboard**: [http://localhost:3001](http://localhost:3001)
- **API server**: [http://localhost:3000](http://localhost:3000) (health check at `/health`)

#### Server Runtime Roles

`apps/server` supports running as a combined process or split services via the `ROLE` environment variable:

- `all` *(default)* — Runs HTTP API, syncs cron schedules, and starts background workers.
- `api` — Runs only the Express HTTP API.
- `worker` — Runs only BullMQ event and cron workers.
- `schedules` — Registers cron schedules and exits.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start all apps in development mode |
| `pnpm run dev:web` | Start only the web dashboard |
| `pnpm run dev:server` | Start only the API/worker server |
| `pnpm run build` | Build all apps and packages |
| `pnpm run check-types` | Run TypeScript type checks across the workspace |
| `pnpm run env:generate` | Regenerate Varlock TypeScript env definitions |
| `pnpm run db:push` | Push Drizzle schema changes directly to PostgreSQL |
| `pnpm run db:generate` | Generate SQL migration files from schema changes |
| `pnpm run db:migrate` | Run database migrations |
| `pnpm run db:studio` | Open Drizzle Studio |
| `pnpm run auth:generate` | Regenerate Better Auth Drizzle schema (`packages/db/src/schema/auth.ts`) |

---

## Development Notes

### Shared UI Components (`packages/ui`)
Web apps share shadcn/ui primitives from `@aegis/ui`:
- Design tokens & global styles: `packages/ui/src/styles/globals.css`
- Shared components: `packages/ui/src/components/*`
- Add shared primitives from the repo root:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

```tsx
import { Button } from "@aegis/ui/components/button";
```

To add app-specific blocks instead of shared primitives, run the shadcn CLI from `apps/web`.

### Better Auth Schema Generation
After changing auth plugins or schema options, run `pnpm run auth:generate` from the repository root. It executes the Better Auth CLI via `varlock run` using `apps/server/src/config/services.ts`. Review the generated schema in `packages/db/src/schema/auth.ts` and apply changes using your Drizzle migration workflow.
