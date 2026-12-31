# Product plan

## Vision

Najm helps curious people go from "I can see a few bright dots" to "I understand what I am
looking at and when to look". It pairs an honest, calculated sky simulator with a small, curated
curriculum of 25 celestial objects and a planning layer for events. Learning is gamified lightly:
short five-question challenges unlock catalog entries and add up to a transparent level track.

Guiding principles:

1. **Calculated, not faked.** Every position and event comes from Astronomy Engine or curated catalog
   data. The sky is an idealized, clear-sky model and says so everywhere.
2. **Two kinds of visibility, kept separate.** *Astronomical visibility* (is it above the horizon /
   illuminated?) is calculated. *Practical visibility* (could you actually see it from your location?)
   is an estimate with a stated basis, or "unavailable" — never invented.
3. **Honest science first.** No pseudoscience, no overclaiming, no fake precision. Black holes are
   labelled as not visually observable; APOD wording makes clear the picture was published on, not
   necessarily captured on, the birth date.
4. **Accessible by default.** The sky view is usable without a pointer or WebGL, all essential
   information is available as text, and the UI targets WCAG 2.2 AA.

## Audience and routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page: positioning, featured discoveries, the next three celestial events, how it works and the idealized-vs-real-visibility explainer. |
| `/sky` | Primary screen: calculated 3D night sky with time machine, layer toggles, object details and "Visible now" list. |
| `/catalog` | 25-object catalog with search, category chips and status filters (All / Available / Locked). |
| `/catalog/[slug]` | Object detail: image, facts, science, related objects, challenge trigger or a locked view with the unlock level. |
| `/events` | Location-aware events explorer: upcoming list, category filters, saved-only filter, month calendar. |
| `/events/[key]` | Event detail: local times, visibility assessment, reminder selection, ICS download and save. |
| `/observatory` | Signed-in home: level hero, XP, badges, unlocked collection, saved events, favorites, observing conditions, Cosmic Birthday, settings. |
| `/register`, `/login` | Email/password accounts (Supabase or local SQLite). |
| `/onboarding` | First-run wizard: welcome, location (search / geolocation / default), optional birth date. |

## Core features

### 1. The sky (`/sky`)

- 3D scene rendered from 5,044 catalogued stars, 88 constellation stick figures, the Sun, the Moon,
  seven planets (Mercury through Neptune) and 25 catalog markers — including dashed reticles for
  black holes.
- **Interactions:** drag to look with inertia, wheel/pinch FOV zoom, click/tap markers via angular
  raycast picking, keyboard controls (arrow keys look, `+`/`−` zoom, `Home` resets), `Reset view`.
- **Layers toolbar:** Constellations, Labels, Categories popover with per-category counts, Reset
  view, Visible now.
- **Idealized statement:** permanently visible —
  `Idealized clear-sky view — calculated positions, not a photograph. Light pollution and weather are not applied.`
  with an "Idealized" badge popover explaining the model.
- **Time dock:** hourly slider in 5-minute steps, ±1 hour buttons, 1× play/pause, date picker, Now.
  The HUD shows location, local date/time and time zone.
- **Object panel:** on ≥1024px a 380px right panel; below that a bottom sheet. Shows image, name,
  category, facts, live altitude/azimuth, astronomical vs practical visibility with reasons and
  provenance, "Open full details" and either a challenge trigger or "Unlocks at Level X".
- **Empty state hint:** `Drag to look around · Scroll to zoom · Tap an object`.
- **Visible now:** accessible list/dialog of all 25 catalog objects (including below-horizon ones)
  with live altitude, direction and practical visibility.
- **Fallback:** if WebGL is unavailable, an accessible alert plus the full Visible now list and time
  dock replace the canvas. Ground occludes below-horizon objects. DPR capped at 2, reduced motion
  respected, scene lazy-loaded with `ssr: false`.

### 2. Catalog and challenges

- 25 objects across 8 categories; each has facts, science copy, image + credit, related objects and
  five quiz questions (125 total).
- **Availability is level-gated:** at Level 1 only **The Moon, Jupiter and Sirius** are available.
  Every subsequent level unlocks **two** more objects (`available = min(25, 3 + 2 × (level − 1))`).
  Locked objects show a teaser, required level and CTA, and reveal no quiz or science content.
- **Quiz flow:** a "Before you start" notice gates Q1; five multiple-choice questions in shuffled
  order; pass at 4/5 or better.
  - First pass: +100 XP (once per object), object is unlocked/added to the collection.
  - Retakes: practice only, no additional XP.
  - Result screen: score ring, per-question explanations, XP/practice text, level-up panel listing
    the two newly available objects, new badges, Retry (failed attempts only) or Done.
- Guests can read available object pages and browse the catalog, but starting a challenge prompts
  sign-in.
- Server-side gates: the backend re-checks level, availability and "viewed" state on every submit and
  canonicalizes answers against server-held keys; clients never receive answer keys.

### 3. Progression

- `level = floor(totalXP / 200) + 1` — Level 2 at 200 XP (the second first-pass), maximum reachable
  Level 13 at 2,500 XP from all 25 objects.
- XP is an append-only ledger with a uniqueness constraint so a first pass pays out at most once.
- Seven badges (e.g. First Light for the first pass, Pathfinder, Deep Sky Explorer, Planetary
  Scholar, Perfect Five, Night Planner, Sky Storyteller).
- Level titles, XP progress bar, next-unlock preview and badge summary appear in the Observatory.

### 4. Events and planning

- Computed eclipses (solar/lunar), planetary conjunctions/oppositions and season markers, plus
  curated IMO meteor showers, for a chosen location and time window.
- Filter by category, toggle "saved only" for signed-in users, and browse by month in a calendar.
- Event detail shows local start/peak times, visibility estimate with basis, reminder lead-time
  selection, an RFC 5545 `.ics` download with `VALARM`, and save/remove to the Observatory.
- Saved events appear in the Observatory with reminder information.

### 5. Observatory

Signed-in dashboard with the level hero, badge case, unlocked collection, saved events, favorite
objects, observing conditions (weather via Open-Meteo gracefully marked unavailable, self-reported
Bortle estimate, Moon phase), **Cosmic Birthday** (APOD for the birth date, with archive-start
handling and honest wording) and profile settings (display name, location, birth date, password).

### 6. Accounts and onboarding

- Email/password registration and sign-in, sign-out, protected routes via `src/proxy.ts` and
  server-side checks.
- Onboarding wizard: welcome → location (geocode search, browser geolocation with reverse lookup,
  or a sensible default) → optional birth date → Observatory.
- Signed-in users who already onboarded are redirected away from `/onboarding`.

## Content model

- 25 catalog objects in `src/content/objects/*.ts`, one quiz per object with five questions and
  explanations. `scripts/validate-content.ts` enforces counts, unique IDs, option validity, unlock
  order (3 starter + 2 per level), image files and credits.
- Distribution: planets 7, constellations 4, stars 3, nebulae 3, other 2, star clusters 2, galaxies 2,
  black holes 2. Unlock tiers: Level 1 has 3 objects; Levels 2–12 have 2 each.
- Sky data: `src/content/sky/stars.json` (5,044 stars) and `constellations.json` (88 figures), with
  provenance in `src/content/sky/README.md`.
- Persistent wording rules: the idealized clear-sky statement, the black-hole note
  (`Not visually observable — marker shows the position of its host region/galaxy.` in the sky) and
  the APOD wording `Astronomy Picture of the Day for [birth date] — published on that date; it may
  have been captured earlier.`

## States and quality bar

- Loading skeletons for catalog, event, observatory and catalog-detail routes.
- Empty states (no filtered objects, no saved events, no favorites, APOD missing), error states
  (route `error.tsx`, inline form and API errors) and a styled `not-found.tsx`.
- Responsive layouts verified at 375, 768, 1024 and 1440 px; mobile sky toolbar collapses to an icon
  column and the object panel becomes a bottom sheet.
- Target WCAG 2.2 AA: skip link, landmarks, focus-visible rings, keyboard-operable dialog/popover,
  screen-reader labels for the canvas (`role="img"` + summary), live regions for async regions and
  reduced-motion support.

## Out of scope / non-goals

- No live telescope feeds, all-sky cameras or photographic sky rendering.
- No light-pollution or weather dimming of the idealized view.
- No social features, comments or leaderboards in this release.
- Live Supabase deployment is prepared but unverified in this environment (see README).
