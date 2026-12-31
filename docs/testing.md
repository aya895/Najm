# Testing

Najm is verified on three levels: unit tests, integration tests with Testing Library, and
end-to-end tests with Playwright against a production build and the local SQLite backend.

| Suite | Command | Current result |
| --- | --- | --- |
| Unit + integration (Vitest) | `npm run test` | 12 files, 158 tests passing |
| Content validation | `npm run validate:content` | 25 objects, 125 questions, valid |
| Type checking | `npm run typecheck` | Passing |
| Lint | `npm run lint` | Passing |
| End-to-end (Playwright) | `npm run test:e2e` | 14 tests passing (Chromium) |
| Production build | `npm run build` | Passing |

## Unit tests (`tests/unit`)

| File | Focus |
| --- | --- |
| `astronomy.test.ts` | Coordinate conversions, formatting, local time/zone helpers, separation maths. |
| `events.test.ts` | Event window computation, key stability, visibility factors, ICS escaping/VALARM, query parsing. |
| `gamification.test.ts` | `xpLevel`/`xpForLevel`, unlock tiers, availability formula, newly available objects, badge criteria. |
| `content.test.ts` | Catalog integrity: 25 objects, 8 categories, 125 questions, 5 options each with valid answers/explanations, image references, unlock distribution (3 at L1 + 2 per level L2–L12), public projection strips answer keys. |
| `backend-local.test.ts` | SQLite backend in-memory: registration/login, scrypt verification, sessions, onboarding profile, quiz gating and submission, first-pass XP once only, retake practice, level-up, badges, favorites, saved events, APOD cache. |
| `integrations.test.ts` | APOD validation (date bounds, archive start, safe media URLs), geocoding parsing, environment/weather fallbacks. |
| `sky-compute.test.ts` | Sky scene computations: star directions, solar bodies, marker alt/az and above-horizon filtering, black-hole metadata, practical visibility reasons. |

Run a single file with `npx vitest run tests/unit/gamification.test.ts`.

## Integration tests (`tests/integration`)

Rendered in jsdom via Vitest + Testing Library with polyfills in `vitest.setup.ts` (`ResizeObserver`,
`matchMedia`, pointer capture, `scrollIntoView`, jest-dom matchers, cleanup):

| File | Focus |
| --- | --- |
| `quiz-flow.test.tsx` | Five-question flow with shuffled order, acknowledgement notice before Q1, pass/fail results, explanations, XP/practice text, level-up panel, retry, keyboard/Escape handling, error states. |
| `catalog-explorer.test.tsx` | Search + category + status filters and their combination, result counts, empty state and clear-filters, locked vs available card affordances. |
| `events-explorer.test.tsx` | Category and saved-only filters, upcoming list rendering, calendar interactions and empty state. |
| `location-dialog.test.tsx` | Place search, selecting a result, geolocation permission/denied/unsupported paths, default location and Bortle selection. |
| `sky-time.test.tsx` | Time dock controls: ±1 hour, 5-minute slider steps, playing/pausing, date change, Now, HUD formatting and hydration-safe initial instant. |

## End-to-end tests (`tests/e2e`)

Playwright drives Chromium at 1440×900 (mobile test overrides viewport to 390×844) against
`next start`. Configuration: `playwright.config.ts`.

```bash
npx playwright install chromium   # once
npm run test:e2e                  # builds + starts server on :3100 if none is running
E2E_BASE_URL=http://localhost:3000 npm run test:e2e   # run against an existing server
E2E_PORT=3200 npm run test:e2e    # different port
```

- `webServer` runs `npm run build && npx next start -p ${PORT}` with `reuseExistingServer: true`, so
  a locally running production server is reused rather than rebuilt. Stop any process holding
  `.next` before rebuilding manually.
- Tests run serially (`workers: 1`), with traces and screenshots retained only on failure in
  `test-results/`.
- Every test creates fresh accounts with unique e-mail addresses in `.data/najm.db`; data is
  intentionally not cleaned up.

### Specs

| Spec | Coverage |
| --- | --- |
| `public.spec.ts` | Landing page (hero, featured discoveries, upcoming events, explainers, no console/page errors), guest catalog (25 cards, 3 available / 22 locked, locked view has no challenge trigger, guest challenge prompts sign-in with `next` preserved), 404 pages, invalid login error. |
| `auth-progress.spec.ts` | Protected-route redirects; register → onboarding → Observatory (Level 1, 0 XP, next unlocks Saturn & Orion); signed-in `/onboarding` redirect; catalog gates (3 available, 22 locked, "Unlocks at Level 7" on Mercury, status/search/category filters); locked detail hides quiz and science; sign-out/sign-in; full quiz journey (notice gating, Moon first pass +100 XP & First Light badge, practice retake with no extra XP, Jupiter pass crossing 200 XP → Level 2 "Night Watcher" + two newly available objects with links, Orion failed attempt → Retry back to intro, Observatory reflection, catalog gate moving to 5 available, best score and attempts); duplicate registration and wrong password errors. |
| `events-observatory.spec.ts` | City-search onboarding (mocked `/api/geocode`), Observatory panels, Cosmic Birthday with mocked `/api/apod` (honest published-on wording, "other" media handling, pre-archive error and archive-start shortcut), events explorer (location label, category filter, saved-only empty state + clear, month calendar navigation), event detail (visibility panel, ICS download containing `BEGIN:VCALENDAR` and `BEGIN:VALARM`, save), saved event in Observatory with reminder + remove, favorite from catalog appearing in Observatory, display-name settings persisting across reload. |
| `sky.spec.ts` | Idealized statement + "Idealized" popover, categories popover counts (8 rows, planets 7), layer toggles without console errors; time dock (±1h, slider steps, HUD sync, play/pause, date picker, Now); Visible now lists all 25 unique objects and selecting Sagittarius A* shows the black-hole note, practical visibility basis and locked/available states; keyboard look/zoom/reset, pointer drag, wheel zoom and Reset view verified via label positions; mobile 390×844 toolbar/HUD non-overlap and bottom-sheet panel; forced no-WebGL fallback keeps the alert, all 25 objects (including below-horizon group and black-hole note) and a working time dock. |

### Helpers (`tests/e2e/helpers.ts`)

- `mockGeocode(page)` intercepts `**/api/geocode**` with deterministic place results.
- `register`, `signIn`, `completeOnboarding`, `registerAndOnboard` drive the real auth/onboarding UI
  (local SQLite backend). `completeOnboarding({ city })` optionally selects the mocked Manchester
  result; otherwise it continues with the default location.
- `openQuizAndAcknowledge`, `answerQuiz(page, objectId, "correct" | "wrong")` read the catalog
  content in Node (tests may import `src/content/catalog`; client bundles never do) to match each
  shuffled option by its prompt text, so answers are independent of server-side shuffling.
- `visibleSkyLabels`, `pickTrackableLabel` locate on-screen marker `<span>` labels inside
  `[data-testid="sky-canvas-region"]` for camera motion assertions.

## Notes and known quirks handled by the tests

- **Hydration and time:** `/sky` passes a server-generated `initialInstantIso` into `useSkyTime` so
  SSR and the first client render agree even across minute boundaries; tests must not assert the
  exact clock minute, only deltas and explicit date/slider values.
- **Next.js route Activity:** Next 16 keeps previously visited route trees mounted in hidden
  `<Activity>` boundaries and React can briefly expose duplicate nodes during hydration. E2E tests
  therefore wait for a count of 1 (or use `.first()`) before interacting with elements that can be
  duplicated transiently (for example `favorite-button`, `settings-display-name`), and scope to the
  specific region.
- **External network is mocked or avoided:** geocoding and APOD calls are route-mocked; events, sky
  and ICS calculations run fully locally. No test depends on live external services.
- **Canvas:** Chromium runs WebGL headless via SwiftShader, so the real 3D scene is exercised; the
  fallback test forces `getContext("webgl…")` to return `null`.

## Manual verification checklist

- `npm run build && npm run start`, then walk `/`, `/sky`, `/catalog`, `/catalog/moon`,
  `/catalog/mercury`, `/events`, `/events/[first]`, `/register`, `/onboarding`, `/observatory`,
  `/login`, an unknown route, and `/sky` at 375/768/1024/1440 px.
- In `/sky`: drag with inertia, wheel zoom, pinch on a touch device, tap markers, toggle every layer,
  scrub the time slider and press play, change the date, use Visible now, move with keyboard only,
  and verify the panel becomes a bottom sheet below 1024 px.
- With browser WebGL disabled: confirm the fallback alert, the 25-object list (above and below
  horizon) and the time dock remain usable.
- Screen-reader spot check: skip link, heading order, canvas summary and visible labels, quiz
  dialog trap/Escape, form error announcements, live regions.

## Not covered / limitations

- No automated test runs against a live Supabase project, live Nominatim, Open-Meteo or NASA APOD;
  the Supabase path remains unverified beyond static review.
- No visual regression screenshots in CI; the sky scene is validated by DOM/state assertions and
  label movement rather than pixel comparison.
- Real-device touch gestures (pinch zoom) and screen-reader behaviour are verified manually.
