# Design system — "Nocturne Observatory"

Najm's visual language is a calm, instrument-grade nocturnal observatory: deep slate-navy sky,
high-contrast starlight ink, crisp hairline rules, and restrained cyan and brass accents. It feels
like a modern star atlas and planetarium almanac rather than a glowing SaaS template — progress is
shown through clear numeric readouts rather than flashy effects.

## Visual direction

- **Mood:** quiet night observation; flat tonal depth without neon clutter.
- **Surfaces:** opaque layered slate-navy surfaces (`void → abyss → deep → surface → surface-2`)
  with 1px hairline borders and tighter corner radii (`6 / 8 / 12 / 16 px`). Blur is reserved strictly
  for overlays that float directly over the 3D sky canvas and the sticky header.
- **Accents:** deep celestial teal-blue (`--primary`) for primary actions; sky cyan (`--cyan`) for
  calculated/interactive/focus cues; warm starlight brass (`--starlight`) for achievements, XP, and
  highlights; green/amber/red for visibility and status. Accent color is never the only carrier of meaning.
- **Imagery:** real astronomical imagery with explicit credit lines (source link + license) and
  clean fallback handling.

## Tokens

Defined as CSS custom properties in `src/app/globals.css` and exposed to Tailwind v4 through
`@theme inline` (`bg-void`, `text-ink-2`, `border-hairline`, `text-cyan`, …).

### Colour

| Token | Value | Role |
| --- | --- | --- |
| `--void` | `#081423` | Page background |
| `--abyss` | `#0c1c30` | Primary canvas / deepest panel |
| `--deep` | `#10243c` | Media backing / inset band |
| `--surface` | `#152c48` | Card surface |
| `--surface-2` | `#1b3759` | Raised / hover surface |
| `--border` / `--border-strong` | `rgba(148,195,224,.14 / .28)` | Hairlines |
| `--text` (`ink`) | `#e9f2f9` | Primary text |
| `--text-2` (`ink-2`) | `#b4c8d9` | Body text on dark |
| `--muted` | `#8ca7bd` | Secondary/meta text |
| `--primary` / hover / active | `#0f7294` / `#1585ab` / `#0b5a76` | Primary actions |
| `--iris` | `#5e99c0` | Secondary sky-blue accent |
| `--cyan` | `#5ccae0` | Links, focus rings, interactive accents |
| `--starlight` | `#e0aa6e` | Warm meteor highlight, favorites, XP |
| `--success` / `--warning` / `--danger` | `#5dd4a8` / `#e6b363` / `#ec7884` | Status |

Text colours are chosen against the dark surfaces to meet WCAG AA (4.5:1 for body text, 3:1 for
large text/UI boundaries). Status is always paired with text or an icon (for example visibility
badges and provenance tags).

### Typography

| Role | Family | Usage |
| --- | --- | --- |
| Display | DM Sans (400/500/600/700) | Headings and section titles (`font-display`) |
| Sans | Nunito (400/500/600/700) | Paragraphs, body copy, controls, numeric readouts (`font-sans`, `tabular-nums`) |
| Mono | IBM Plex Mono (400/500/600) | Times, coordinates, altitudes, magnitudes (`font-mono`) |

Fonts are loaded with `next/font/google` (`display: swap`) and exposed as CSS variables. Section
kickers use the sentence-case `.eyebrow` utility in DM Sans.

### Spacing, radius, depth

- Tailwind spacing scale; page content containers max out at ~1200–1280 px with 16/24/32 px gutters
  (`px-4 sm:px-6 lg:px-8`).
- Radius tokens: `sm 6px`, `md 8px`, `lg 12px`, `xl 16px`; cards use `rounded-xl` (`12px`) with
  `rounded-2xl` reserved for hero plates and dialogs, and `rounded-full` for true status pills.
- Layout favors hairline dividers (`border-t`, `border-b`, `divide-y`) over nested bordered boxes.
- Elevation is tonal; floating overlays use `--shadow-float: 0 18px 48px rgba(2,5,12,.52)`.
- Utility classes: `.surface-card` (flat opaque panel), `.glass-panel` (blurred canvas overlay),
  `.nebula-field` (subtle deep-navy band), `.star-field` (sparse star scatter), `.field-input`
  (form fields with visible focus and `aria-invalid` states).

### Motion

- Short 150–250 ms transitions for colour/transform; `fade-up` entrance, `twinkle`/`drift` for
  ambient background only.
- `prefers-reduced-motion: reduce` disables ambient animations, entrance movement and sky inertia.
- Dialogs/popovers animate opacity/scale only; no motion is required to understand state.

## Component inventory

### Primitives (`src/components/ui`)

Radix-based, styled with `class-variance-authority` and `cn()`:

- `Button` — variants `primary`, `secondary`, `ghost`, `outline`, `danger`; sizes `sm`, `md`, `lg`,
  `icon`; minimum 44 px touch targets for primary actions; `asChild` for links.
- `Input`, `Label`, `Checkbox`, `RadioGroup`, `Switch`, `Separator`, `Progress`, `Tabs`, `Tooltip`,
  `Popover`, `Dialog` (modal with focus trap, Escape to close, labelled titles), `Skeleton`,
  `Badge`, `Sonner` toaster.

### Data display (`src/components/data`)

- `VisibilityBadge` — coloured pill + text + icon for visibility tones (`visible`, `partial`,
  `daylight`, `not-visible`, `neutral`); always pairs tone with a label so colour is not the only cue.
- `ProvenanceTag` — small label stating where a value comes from (calculated, estimated, reported,
  unavailable).
- `ScoreRing` — accessible circular score indicator used in quiz results.
- `StatTile` — compact label/value tile for HUD and detail metrics.
- `EmptyState`, `ErrorState` — consistent icon + title + description + optional action, used
  everywhere data can be empty or fail.

### Gamification (`src/components/gamification`)

- `LevelBadge` — level number + title (e.g. "Sky Novice", "Night Watcher").
- `XpBar` — progress toward the next level with explicit `current / 200 XP` text.
- `BadgeCard` — earned vs locked styling with criteria notes.

### Layout (`src/components/layout`)

- `SiteHeader` — sticky translucent header with logo, primary nav (Sky, Catalog, Events,
  Observatory), location pill, sign-in/register or account menu; collapses to a mobile menu below
  `md`.
- `SiteFooter`, `Logo`, `SignOutButton`, `AppChrome` (header + main + footer + skip link).
- `LocationDialog` + `LocationPill` — place search, "use my location", default location, Bortle
  class estimate.

### Feature composites

Catalog (`ObjectCard`, `CategoryChip`, `StatusPill`, `LockedObjectView`, `ObjectDetailContent`,
`FavoriteButton`, `ImageCreditLine`), Quiz (`QuizFlow` with intro notice, question, result),
Events (`EventsExplorer`, `EventCard`, `EventVisibilityPanel`, `SaveEventButton`, `MonthCalendar`),
Observatory panels (`CosmicBirthdayPanel`, `EnvironmentPanel`, `SavedEventsPanel`, `SettingsPanel`),
Sky (`SkyHud`, `SkyToolbar`, `TimeDock`, `SelectedObjectPanel`, `VisibleNowDialog`, `SkyFallback`).

## Interaction and state patterns

- **Loading:** route-level skeletons (`loading.tsx`) and component skeletons (`Skeleton`), with
  `aria-busy` on in-flight regions and spinners inside disabled buttons during server actions.
- **Empty:** `EmptyState` with a clear next action (clear filters, browse catalog, add a location).
- **Errors:** inline `role="alert"` blocks for forms/auth, `ErrorState` for data regions, a route
  error boundary with retry, and a styled 404 page.
- **Toasts:** `sonner` for confirmations ("Settings saved", "Added to favorites") with fixed
  positions that do not cover controls; never the sole feedback channel.
- **Dialogs:** Radix Dialog — labelled title/description, focus trapped, Escape closes, trigger
  restores focus. Mobile sky uses a bottom sheet variant for the selected object panel.

## Responsive behaviour

Breakpoints follow Tailwind defaults (`sm 640`, `md 768`, `lg 1024`, `xl 1280`). Verified layouts:

- **375 px / mobile:** single column; sky toolbar becomes a vertical icon column at top-right; HUD
  width constrained so it never overlaps the toolbar; selected object panel is a bottom sheet.
- **768 px:** two-column card grids where useful; header switches to desktop navigation.
- **1024 px:** sky switches from bottom sheet to the fixed 380 px right-hand object panel; catalog
  detail gains its sticky right-hand challenge/facts column.
- **1440 px:** full page containers centred with comfortable margins; sky scene fills the viewport.

## Accessibility standards (WCAG 2.2 AA target)

- **Structure:** one `h1` per page, logical heading levels, `<header>`, `<nav>`, `<main id="main">`,
  `<footer>`, skip-to-content link as the first focusable element.
- **Keyboard:** all interactive elements reachable in order with visible `focus-visible` rings
  (2 px cyan); dialogs/popovers trap and return focus; the sky supports arrow-key look, `+`/`−`
  zoom and `Home` reset without a pointer.
- **Canvas alternative:** the 3D canvas wrapper is `role="img"` with a live summary; a full text
  list of all 25 objects ("Visible now") and the WebGL fallback expose every value available in the
  scene. Below-horizon objects remain listed there as not visible.
- **Live regions:** status changes (selection changes, quiz submission, async results, toasts) use
  polite `aria-live` or alerts; loading regions set `aria-busy`.
- **Colour independence:** badges and status pills include text and icons; links are underlined or
  paired with iconography and reach 3:1 contrast against adjacent colours.
- **Motion:** respects `prefers-reduced-motion`; no flashing content; autoplay of the sky clock is
  user-initiated and pausable.
- **Forms:** every input has a persistent `<label>`, errors are linked with `aria-describedby` and
  `aria-invalid`, and messages explain how to fix the problem.
- **Touch targets:** interactive controls aim for ≥44×44 px in primary flows (buttons, nav links,
  chips and bottom-sheet close buttons).
