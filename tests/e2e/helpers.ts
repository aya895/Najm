import { expect, type Locator, type Page } from "@playwright/test";
import { CATALOG_OBJECTS } from "../../src/content/catalog";

export const PASSWORD = "Orbit!2345";

/** Deterministic city used by geocoding mocks (no external network calls in tests). */
export const MANCHESTER = {
  label: "Manchester, England, United Kingdom",
  name: "Manchester",
  latitude: 53.4794,
  longitude: -2.2453,
  timezone: "Europe/London",
  country: "United Kingdom",
};

export function uniqueEmail(prefix = "e2e"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/** Mock `/api/geocode` (search + reverse) so location flows never hit Nominatim. */
export async function mockGeocode(page: Page): Promise<void> {
  await page.route("**/api/geocode**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("q")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          mode: "search",
          results: [MANCHESTER],
          attribution: "Search by OpenStreetMap Nominatim",
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        mode: "reverse",
        result: MANCHESTER,
        fallback: { ...MANCHESTER, name: "Selected coordinates" },
        attribution: "Search by OpenStreetMap Nominatim",
      }),
    });
  });
}

/** Create a fresh account through the register form; lands on `/onboarding`. */
export async function register(
  page: Page,
  options: { name?: string; email?: string; password?: string } = {},
): Promise<string> {
  const email = options.email ?? uniqueEmail();
  await page.goto("/register");
  await page.getByTestId("register-name").fill(options.name ?? "E2E Observer");
  await page.getByTestId("register-email").fill(email);
  await page.getByTestId("register-password").fill(options.password ?? PASSWORD);
  await page.getByTestId("register-submit").click();
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
  return email;
}

/**
 * Step through onboarding. With `city: "Manchester"` the mocked geocoder result is selected;
 * otherwise the pre-filled default location is accepted.
 */
export async function completeOnboarding(page: Page, options: { city?: string } = {}): Promise<void> {
  await page.getByTestId("onboarding-start").click();
  if (options.city) {
    await page.getByTestId("onboarding-city-search").fill(options.city);
    await page.getByTestId("onboarding-search-results").locator("button").first().click();
  }
  await expect(page.getByTestId("onboarding-current-location")).toBeVisible();
  if (options.city) {
    await expect(page.getByTestId("onboarding-current-location")).toContainText(options.city, { timeout: 10_000 });
  }
  await page.getByTestId("onboarding-location-continue").click();
  await page.getByTestId("onboarding-skip-birthday").click();
  await expect(page).toHaveURL(/\/observatory/, { timeout: 20_000 });
}

/** Register + finish onboarding in one step. */
export async function registerAndOnboard(
  page: Page,
  options: { name?: string; city?: string } = {},
): Promise<string> {
  const email = await register(page, { name: options.name });
  await completeOnboarding(page, { city: options.city });
  return email;
}

export async function signIn(page: Page, email: string, password: string = PASSWORD): Promise<void> {
  await page.goto("/login");
  await page.getByTestId("login-email").fill(email);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
}

/**
 * Open the quiz dialog from the object's detail page and acknowledge the "Before you start"
 * first-pass notice. Asserts that no question is rendered before acknowledgement.
 */
export async function openQuizAndAcknowledge(page: Page): Promise<Locator> {
  await page.getByTestId("quiz-open-button").click();
  const dialog = page.getByTestId("quiz-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId("quiz-intro")).toBeVisible();
  await expect(dialog.getByTestId("quiz-question")).toHaveCount(0);
  await dialog.getByTestId("quiz-ack-button").click();
  return dialog;
}

/**
 * Answer all five questions. "correct" picks the right option from the bundled content;
 * "wrong" picks the first incorrect option. Stops after the fifth answer so the result view shows.
 */
export async function answerQuiz(page: Page, objectId: string, mode: "correct" | "wrong"): Promise<void> {
  const object = CATALOG_OBJECTS.find((item) => item.id === objectId);
  if (!object) throw new Error(`No catalog content for ${objectId}`);
  for (let questionNumber = 1; questionNumber <= 5; questionNumber++) {
    const form = page.getByTestId("quiz-question");
    await expect(form).toBeVisible();
    const prompt = (await form.locator("legend").innerText()).trim();
    const content = object.quiz.find((question) => question.prompt.trim() === prompt);
    if (!content) throw new Error(`Question prompt not found in content: ${prompt.slice(0, 80)}`);
    const correctText = content.options[content.correctIndex].trim();
    const options = form.locator('label[data-testid^="quiz-option-"]');
    const count = await options.count();
    let target = -1;
    for (let index = 0; index < count; index++) {
      const text = (await options.nth(index).innerText()).trim();
      const isCorrect = text === correctText;
      if ((mode === "correct" && isCorrect) || (mode === "wrong" && !isCorrect)) {
        target = index;
        break;
      }
    }
    if (target < 0) throw new Error(`No ${mode} option found for question ${questionNumber}`);
    await options.nth(target).click();
    await form.getByTestId("quiz-next-button").click();
  }
}

export type SkyLabelBox = { text: string; x: number; y: number; width: number; height: number };

/**
 * Visible text labels rendered inside the 3D canvas region (drei `<Html>` spans). Used by the
 * keyboard/drag/zoom tests to observe camera movement without depending on a particular object.
 */
export async function visibleSkyLabels(page: Page): Promise<SkyLabelBox[]> {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="sky-canvas-region"]');
    if (!root) return [];
    const cardinal = new Set(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]);
    const labels: SkyLabelBox[] = [];
    for (const element of Array.from(root.querySelectorAll("span"))) {
      const text = (element.textContent ?? "").trim();
      if (text.length < 2 || cardinal.has(text.toUpperCase())) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width < 6 || rect.height < 4) continue;
      if (rect.right < 0 || rect.bottom < 0 || rect.left > window.innerWidth || rect.top > window.innerHeight) continue;
      const style = window.getComputedStyle(element);
      if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) continue;
      labels.push({ text, x: rect.x, y: rect.y, width: rect.width, height: rect.height });
    }
    return labels;
  });
}

/** Pick a unique label near the horizontal edges of the central viewing band (moves on pan/zoom). */
export function pickTrackableLabel(labels: SkyLabelBox[], viewport: { width: number; height: number }): SkyLabelBox | null {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label.text, (counts.get(label.text) ?? 0) + 1);
  const centerX = viewport.width / 2;
  const candidates = labels.filter((label) => {
    if ((counts.get(label.text) ?? 0) !== 1) return false;
    if (label.text.length > 34) return false;
    const offset = Math.abs(label.x + label.width / 2 - centerX);
    return offset >= 50 && offset <= viewport.width * 0.32 && label.y > 140 && label.y < viewport.height - 260;
  });
  candidates.sort((a, b) => Math.abs(b.x - centerX) - Math.abs(a.x - centerX));
  return candidates[0] ?? null;
}

export function viewportSize(page: Page): { width: number; height: number } {
  const size = page.viewportSize();
  return size ?? { width: 1440, height: 900 };
}
