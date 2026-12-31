# Architecture

## Stack

- **Framework:** Next.js 16.5.3 App Router, React 19.3, TypeScript (strict), server components and
  server actions. `cacheComponents: false`, images unoptimized, Turbopack CSS loader configured in
  `next.config.ts`.
- **3D sky:** Three.js 0.188 with `@react-three/fiber` and `@react-three/drei`, loaded client-side
  only through `next/dynamic` with `ssr: false`.
- **Astronomy:** `astronomy-engine` for positions, rise/set, Moon phase, eclipses and event scans;
  `luxon` for local time/zone rendering; `tz-lookup` for timezone from coordinates.
- **UI:** Tailwind CSS v4, Radix UI primitives, `class-variance-authority`, `tailwind-merge`,
  `lucide-react`, `sonner` toasts, `framer-motion` (reduced-motion aware).
- **Validation/API:** Zod 4 schemas on route handlers and actions; NASA APOD and Open-Meteo via
  `fetch`; Nominatim geocoding proxied server-side.
- **Backend:** `SkyBackend` interface with two implementations — local SQLite (`node:sqlite`) and
  Supabase (`@supabase/ssr` + `@supabase/supabase-js`).

## High-level layout

```
src/app/          Route segments and HTTP handlers (thin: fetch data, compose feature components)
src/features/     Vertical slices: components, client state, server actions, feature-local helpers
src/components/   Cross-feature layout (app chrome), UI primitives, data-display widgets
src/content/      Type-safe catalog content + bundled astronomical data (server-only entry)
src/lib/          Pure domain libraries (astronomy, events, gamification, environment, geocoding, backend)
src/proxy.ts      Next.js 16 proxy (session cookie refresh for Supabase, route protection)
```

### Rendering model

- Server components load content and backend data (`getBackend()`, `resolveViewer()`), compute
  status and hand serializable props to client components.
- `"use server"` modules contain only async server actions. Shared state shapes live in separate
  modules (for example `src/features/auth/state.ts`) because a `"use server"` file may only export
  async functions.
- Route handlers that touch cookies or live data declare `export const dynamic = "force-dynamic"`.

### Answer-key isolation

Quiz prompts/options/explanations and catalog science content live under `src/content`, whose
server entry (`src/content/server.ts`, guarded by `server-only`) is imported only by server code.
Client components receive a `PublicCatalogObject` produced by `toPublicObject()` — a whitelisted
projection with no quiz answer keys. `quiz_questions` (local table / Supabase table) is never
readable by clients directly. The backend returns shuffled question payloads without correct
answers and canonicalizes submitted answers itself.

## 3D sky subsystem

`src/app/sky/page.tsx` → `SkyExplorer` (client):

```
SkyExplorer
├── SkyHud            idealized badge/popover + permanent statement, location, local time
├── SkyToolbar        Constellations, Labels, Categories popover (counts), Reset view, Visible now
├── SkyCanvasBoundary WebGL detection + error boundary; falls back to SkyFallback
│   └── SkyCanvas (dynamic, ssr:false)
│       └── Canvas (dpr [1,2], camera fov 65, near 0.05, far 80)
│           ├── SkyRig          imperative look/zoom controls (drag inertia, wheel/pinch, keys, reset)
│           └── SkyScene        star points (ShaderMaterial), constellation lineSegments,
│                               solar bodies, marker billboards + Html labels, Ground + horizon ring
├── TimeDock          slider (5-min steps), ±1h, play/pause, date picker, Now
├── SelectedObjectPanel  right panel ≥1024px / bottom sheet <1024px
└── VisibleNowDialog  accessible list of all 25 objects
```

Key details:

- `compute.ts` produces a scene snapshot for the current instant/location: star unit vectors,
  constellation segments, solar body positions, and the 25 markers with altitude/azimuth, angular
  separation and practical visibility. Calculations run with Astronomy Engine; results are memoized
  per minute/location.
- **Hydration safety:** the server page passes `initialInstantIso={new Date().toISOString()}`;
  `useSkyTime(timezone, initialInstantIso?)` uses it for SSR and the first client render, then
  resyncs to the live clock on mount. This avoids text mismatches at minute boundaries.
- **Picking:** marker clicks are resolved by angular proximity (raycast against unit-sphere
  directions), not by tiny 3D hit meshes, so markers remain easy to tap.
- **Ground:** an opaque lower-hemisphere shell and horizon ring occlude below-horizon bodies and
  labels; only above-horizon markers get labels.
- **Fallback:** `sky-fallback.tsx` renders an accessible alert explaining that the 3D view could not
  start, the full Visible now list (all 25 objects, grouped above/below horizon) and keeps the time
  dock usable. WebGL availability is detected before mounting the Canvas; a runtime error boundary
  catches scene failures.
- **Accessibility:** the canvas wrapper has `role="img"` with a descriptive `aria-label` summary;
  keyboard handlers live on the explorer; reduced-motion disables inertia/auto animation.

## Time and location

- **Location** (`src/features/location`): `LocationProvider` stores the visitor's chosen location
  (label, latitude, longitude, IANA timezone, optional Bortle estimate + source) in local storage
  for guests and in the profile for signed-in users. The dialog supports place search via
  `/api/geocode?q=`, browser geolocation + reverse lookup via `/api/geocode?lat=&lng=`, and a default
  location. Solar timezone is resolved with `tz-lookup` and validated with Luxon.
- **Time** (`useSkyTime`): instant stored in UTC; displayed in the location's IANA timezone. Play
  advances one simulated minute per tick (reduced-motion friendly).

## Backend abstraction

`src/lib/backend/` defines `SkyBackend` (`types.ts`): auth (`getUser`, sign in/up/out), profile,
progress, object views, quiz payloads/submission, favorites, saved events and APOD cache.

```
server.ts        getBackend() — request-scoped factory (React cache)
config.ts        resolveBackendKind(): SKY_BACKEND override, else Supabase if both public vars set, else local
local-*.ts       SQLite implementation: schema, seed, crypto, core logic, server adapter
supabase-server.ts  Supabase adapter using @supabase/ssr cookies + RPCs
viewer.ts        resolveViewer()/getViewer(): user + profile + progress + level
```

- **Local backend:** `.data/najm.db` via `node:sqlite` (`DatabaseSync`). Passwords use scrypt
  with per-user salts and timing-safe comparison; sessions are opaque random tokens stored hashed
  with expiry and referenced by the `sky_session` HTTP-only cookie. Content (catalog metadata,
  questions, badges) is seeded idempotently from `src/content` at startup.
- **Supabase backend:** cookie-based auth, RLS-protected reads, and `SECURITY DEFINER` RPCs for all
  mutations so gates and XP awards are enforced in the database. See `docs/database.md`.
- **Progress rules** (`src/lib/gamification`): one source of truth for XP levels, unlock tiers,
  badges and "newly available" calculations, mirrored in SQL for Supabase.

## Security notes

- Route protection is enforced in `src/proxy.ts` for page navigations and re-checked in server
  components/actions (defense in depth). Server actions validate input with Zod and re-derive
  identity from cookies — never from client-supplied IDs.
- Quiz submission verifies: signed-in user, object exists, object available at the user's level,
  the user has viewed the object, exactly the five question IDs for that object, and computes the
  score server-side. First-pass XP is written in one transaction with a unique constraint.
- ICS generation sanitizes user-supplied location labels and escapes iCalendar text.
- External URLs in APOD payloads are validated (`isSafeMediaUrl`) before rendering as links.
- No secrets are exposed to client bundles; the service-role key is only used by `scripts/seed-supabase.ts`.

## Error, loading and empty states

- Route-level `loading.tsx` skeletons for `/catalog`, `/catalog/[slug]`, `/events`, `/events/[key]`
  and `/observatory`.
- `src/app/error.tsx` (client error boundary with retry) and `src/app/not-found.tsx` (styled 404 with
  navigation back to catalog/home).
- Reusable `EmptyState` and `ErrorState` components for in-page empties and failures; API failures are
  surfaced inline with actionable text.

## Known limitations

- The Supabase adapter/migrations/seed path is implemented but has not been run against a live
  Supabase project in this environment.
- Positions are geocentric/apparent approximations from Astronomy Engine; no atmospheric refraction
  beyond what the library provides, no terrain or local horizon masking.
- Practical visibility is an estimate based on altitude, twilight/daylight, Moon illumination and the
  optional self-reported Bortle class — it is not a sensor measurement.
