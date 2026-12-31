# Najm

Najm is a gamified astronomy web app: a 3D night sky view, an events planner for the upcoming astronomy events, a catalog of curated celestial objects unlocked by quiz challenges. Positions are computed with Astronomy Engine; the sky view is
always labelled as an **idealized clear-sky view** rather than a photograph or a live all-sky camera.

Guests can explore the sky, browse the catalog and events calendar, and use the location picker.
Creating an account unlocks progress tracking, challenges, favorites, saved events, the Observatory
and the Cosmic Birthday panel.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, React Three Fiber/Three.js,
Astronomy Engine, Luxon and Zod.

## Features

- **3D night sky** — location-aware, time-travelling sky view with accessible object markers,
  Visible now list and a no-WebGL fallback.
- **Catalog & challenges** — 25 objects across 8 categories; level-gated availability, five-question
  challenges, XP, badges and unlock progression.
- **Celestial events** — eclipses, meteor showers, conjunctions, oppositions and season markers
  computed for the visitor's location and time zone, with monthly calendar, detail pages, `.ics`
  calendar downloads with reminders, and saved events.
- **Observatory** — signed-in dashboard with progress, badges, saved events, favorites, observing
  conditions, Cosmic Birthday (NASA APOD for a chosen birth date) and profile settings.

## Requirements

- **Node.js 22.5+** and npm. The built-in local backend uses `node:sqlite`.
- For production: a hosted **Supabase** project (recommended and required for persistent data on
  serverless hosts such as Vercel).

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

No environment variables are needed for local development: without Supabase credentials the app
automatically uses its built-in SQLite backend and creates `.data/najm.db` on first use.

```bash
npm run validate:content   # validate 25 objects / 125 questions / unlock tiers / images
npm run typecheck
npm run lint
npm run test               # Vitest unit + integration tests
npm run build              # production build
npm run start              # production server
npm run test:e2e           # Playwright end-to-end suite (see Testing)
```

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run test` | Run Vitest unit and integration tests |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run validate:content` | Validate catalog content, questions, unlock tiers and images |
| `npm run seed` | Seed catalog and quiz data into Supabase (requires service-role key) |

## Environment variables

Copy `.env.example` to `.env.local` for local overrides. Never commit real environment files — only
`.env.example` is tracked.

| Variable | Required for deployment | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (with anon key) | Supabase project URL. Setting this and the anon key switches the default backend to Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes (with URL) | Supabase anon/public key used by the browser and server clients. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes for seeding/admin tasks | Server-only key used by `npm run seed` and privileged server tasks. Never expose it to the browser or prefix it with `NEXT_PUBLIC_`. |
| `SKY_BACKEND` | Recommended in production | `supabase` forces Supabase; `local` forces SQLite. Unset = Supabase when both public Supabase variables are present, otherwise local. |
| `SKY_DB_PATH` | Local development only | Optional path for the local SQLite database file (default `.data/najm.db`). |

External services: geocoding (`/api/geocode`) proxies OpenStreetMap Nominatim server-side, weather
uses Open-Meteo, and Cosmic Birthday calls NASA's keyless `science.nasa.gov` APOD feed. All degrade
gracefully when offline or unavailable.

## Backend verification status

| Path | State |
| --- | --- |
| Local SQLite backend (`node:sqlite`, `.data/najm.db`, scrypt password hashes, `sky_session` cookie) | **Verified.** Covered by unit/integration tests and the full Playwright e2e suite. |
| Supabase adapter (`src/lib/backend/supabase-server.ts`), migrations (`supabase/migrations/`) and seed script (`scripts/seed-supabase.ts`) | **Implemented, not live-verified.** No hosted project credentials were available in this environment, so no Supabase query, RLS policy or RPC was executed against a real project. Verify against your hosted Supabase project before launch. |

## Testing

- **Unit and integration (Vitest + Testing Library):** `npm run test`. Covers astronomy calculations
  and sky compute, gamification rules, content integrity, event computation/ICS, backend logic,
  catalog explorer, quiz flow, location dialog, events explorer and sky time controls.
- **End-to-end (Playwright, Chromium):** `npm run test:e2e`.
  - Install the browser once: `npx playwright install chromium`.
  - By default Playwright builds the app and starts `next start` on port **3100**
    (`E2E_PORT` overrides the port). If a server is already listening on that port it is reused.
  - Set `E2E_BASE_URL` to run against an already-running deployment instead (the config then does
    not start a server).
  - Specs live in `tests/e2e/`: public/guest pages, auth and the full progression journey, events and
    observatory flows (with `/api/geocode` and `/api/apod` mocked), and the 3D sky including the
    no-WebGL fallback and mobile layout.
  - End-to-end tests create unique accounts in the local SQLite database; nothing is cleaned up.

## Project layout

```
src/app/               Routes (landing, sky, catalog, events, observatory, onboarding, auth, API routes)
src/features/          Feature UI, state and server actions (sky, catalog, quiz, events, observatory, …)
src/components/        Shared layout, design-system primitives and data display components
src/content/           Catalog content (25 objects + 125 questions), image credits, sky star/constellation data
src/lib/               Astronomy, events, gamification, environment, backend adapters, geo utilities
public/images/         Catalog and event reference images
supabase/              Migrations, RPCs and setup notes for the hosted backend
tests/                 Vitest unit/integration tests and Playwright e2e specs
scripts/               Content validation and Supabase seeding
docs/                  Product, architecture, database, API, design-system and testing documentation
```

## Important notes

- The sky view is **idealized**: it never dims objects for light pollution or weather. Practical
  visibility (Bortle estimate, Moon phase, daylight, altitude) is shown separately with its basis
  and provenance.
- Black holes are not visually observable; their markers show the position of the host region/galaxy.
- The Astronomy Picture of the Day shown in Cosmic Birthday is the picture **published on** the
  chosen birth date; it may have been captured earlier.
- This repository is not affiliated with NASA, the IAU or any observatory.
