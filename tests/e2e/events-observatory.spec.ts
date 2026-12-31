import { expect, test } from "@playwright/test";
import { mockGeocode, registerAndOnboard } from "./helpers";

const APOD_ARCHIVE_START = "1995-06-16";

function apodPayload(date: string) {
  return {
    date,
    title: `Mocked APOD ${date}`,
    explanation: "A mocked explanation used by the end-to-end test.",
    mediaKind: "other",
    mediaType: "interactive",
    url: null,
    hdUrl: null,
    thumbnailUrl: null,
    copyright: null,
    sourceUrl: `https://science.nasa.gov/image-article/apod-${date}-mock/`,
    sourceName: "NASA Astronomy Picture of the Day",
  };
}

test.describe("Observatory, Cosmic Birthday and celestial events", () => {
  test("onboarding with city search → observatory panels → Cosmic Birthday → events, ICS, save, favorite, settings", async ({ page }) => {
    test.setTimeout(180_000);
    await mockGeocode(page);

    // Mock the NASA APOD endpoint so the test never depends on external network access.
    await page.route("**/api/apod?**", async (route) => {
      const url = new URL(route.request().url());
      const date = url.searchParams.get("date") ?? "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({ ok: false, code: "missing", error: "Choose a date to see its Astronomy Picture of the Day." }),
        });
        return;
      }
      if (date < APOD_ARCHIVE_START) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            code: "before_archive",
            error: `The APOD archive begins on 16 June 1995 — there is no picture of the day before that date. Try ${APOD_ARCHIVE_START} instead.`,
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, payload: apodPayload(date), cached: false, archiveStart: APOD_ARCHIVE_START }),
      });
    });

    await registerAndOnboard(page, { name: "Event Tester", city: "Manchester" });

    // Observatory: all panels render for a new account and the saved location is Manchester.
    await expect(page.getByTestId("observatory-page")).toBeVisible();
    await expect(page.getByTestId("progress-hero")).toContainText(/level 1/i);
    await expect(page.getByTestId("environment-panel")).toBeVisible();
    await expect(page.getByTestId("saved-events-panel")).toBeVisible();
    await expect(page.getByTestId("saved-events-panel")).toContainText("No saved events yet");
    await expect(page.getByTestId("favorites-panel")).toBeVisible();
    await expect(page.getByTestId("cosmic-birthday-panel")).toBeVisible();
    // Environment sits beneath Favorite objects in the left column.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const favorites = document.querySelector('[data-testid="favorites-panel"]');
          const environment = document.querySelector('[data-testid="environment-panel"]');
          if (!favorites || !environment) return false;
          return Boolean(favorites.compareDocumentPosition(environment) & Node.DOCUMENT_POSITION_FOLLOWING);
        }),
      )
      .toBe(true);
    // The profile page no longer embeds the full settings form; it lives at /observatory/settings.
    await expect(page.getByTestId("settings-panel")).toHaveCount(0);

    // --- Cosmic Birthday: honest APOD wording, pre-archive error, archive-start shortcut ---
    const birthday = page.getByTestId("cosmic-birthday-panel");
    await expect(birthday).toContainText("published on that date");
    await birthday.getByTestId("cosmic-birth-date-input").fill("1995-07-04");
    await birthday.getByTestId("cosmic-birth-submit").click();
    const apodResult = birthday.getByTestId("cosmic-birthday-result");
    await expect(apodResult).toBeVisible();
    await expect(apodResult).toHaveAttribute("data-media-kind", "other");
    await expect(birthday.getByTestId("cosmic-birthday-wording")).toContainText("Astronomy Picture of the Day for");
    await expect(birthday.getByTestId("cosmic-birthday-wording")).toContainText("4 July 1995");
    await expect(birthday.getByTestId("cosmic-birthday-wording")).toContainText(
      "published on that date; it may have been captured earlier.",
    );
    await expect(birthday.getByTestId("cosmic-birthday-title")).toHaveText("Mocked APOD 1995-07-04");
    await expect(birthday.getByTestId("cosmic-birthday-other")).toContainText("interactive");
    await expect(birthday.getByRole("link", { name: /Open on NASA's APOD/ })).toHaveAttribute(
      "href",
      "https://science.nasa.gov/image-article/apod-1995-07-04-mock/",
    );

    await birthday.getByTestId("cosmic-birth-date-input").fill("1990-01-01");
    await birthday.getByTestId("cosmic-birth-submit").click();
    const apodError = birthday.getByTestId("cosmic-birthday-error");
    await expect(apodError).toBeVisible();
    await expect(apodError).toHaveAttribute("data-code", "before_archive");
    await expect(apodError).toContainText("Before the APOD archive begins");
    await expect(apodError).toContainText("there is no picture of the day before that date");
    await birthday.getByTestId("cosmic-birth-archive-start").click();
    await expect(birthday.getByTestId("cosmic-birthday-result")).toBeVisible();
    await expect(birthday.getByTestId("cosmic-birthday-title")).toHaveText("Mocked APOD 1995-06-16");

    // --- Events explorer: location-specific events, category filter, saved toggle, calendar ---
    await page.goto("/events");
    await expect(page.getByTestId("events-explorer")).toBeVisible();
    await expect(page.getByTestId("events-explorer").getByTestId("location-pill")).toHaveCSS(
      "border-top-color",
      "rgb(196, 179, 102)",
    );
    await expect(page.getByTestId("events-location-label")).toHaveText("Manchester, England, United Kingdom");
    const upcomingList = page.getByTestId("upcoming-events-list");
    const upcomingCards = upcomingList.getByTestId("event-card");
    await expect(upcomingCards.first()).toBeVisible({ timeout: 20_000 });
    const initialCount = await upcomingCards.count();
    expect(initialCount).toBeGreaterThanOrEqual(3);

    await page.getByTestId("events-category-meteor-shower").click();
    await expect(page.getByText(/Meteor shower filter active\./)).toBeVisible();
    const meteorCards = upcomingList.getByTestId("event-card");
    const meteorCount = await meteorCards.count();
    expect(meteorCount).toBeGreaterThanOrEqual(1);
    expect(meteorCount).toBeLessThanOrEqual(initialCount);
    const categories = await meteorCards.evaluateAll((elements) => elements.map((el) => el.getAttribute("data-category")));
    expect(categories.every((category) => category === "meteor-shower")).toBe(true);

    // Saved-only toggle for a signed-in user with nothing saved shows the empty state; clearing restores the list.
    await page.getByTestId("events-saved-toggle").click();
    await expect(upcomingList.getByTestId("event-card")).toHaveCount(0);
    await expect(page.getByText("No saved events match these filters")).toBeVisible();
    await page.getByTestId("events-clear-filters").click();
    await expect(upcomingList.getByTestId("event-card")).toHaveCount(initialCount);
    await expect(page.getByTestId("events-category-all")).toHaveAttribute("aria-pressed", "true");

    const calendar = page.getByTestId("month-calendar");
    await expect(calendar).toBeVisible();
    const monthBefore = await calendar.getByTestId("calendar-month-label").innerText();
    await calendar.getByTestId("calendar-next-month").click();
    await expect(page.getByTestId("month-calendar").getByTestId("calendar-month-label")).not.toHaveText(monthBefore);
    await page.getByTestId("month-calendar").getByTestId("calendar-prev-month").click();
    await expect(page.getByTestId("month-calendar").getByTestId("calendar-month-label")).toHaveText(monthBefore);
    await page.getByTestId("month-calendar").getByTestId("calendar-today").click();

    // --- Event detail: visibility, ICS with VALARM, save to observatory ---
    const firstCard = upcomingList.getByTestId("event-card").first();
    const eventHref = await firstCard.locator("a").first().getAttribute("href");
    expect(eventHref).toMatch(/^\/events\//);
    await page.goto(eventHref!);
    const visibility = page.getByTestId("event-visibility");
    await expect(visibility).toBeVisible({ timeout: 20_000 });
    await expect(visibility).toContainText(/visibility/i);
    await expect(page.getByText("Calculated", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("event-lead-select")).toBeVisible();
    const icsHref = await page.getByTestId("event-ics-download").getAttribute("href");
    expect(icsHref).toMatch(/^\/api\/events\/.+\/calendar\.ics/);

    const origin = new URL(page.url()).origin;
    const icsResponse = await page.request.get(`${origin}${icsHref}`);
    expect(icsResponse.status()).toBe(200);
    const icsText = await icsResponse.text();
    expect(icsText.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(icsText).toContain("BEGIN:VALARM");

    const saveButton = page.getByTestId("save-event-button").first();
    await saveButton.click();
    await expect(page.getByTestId("save-event-button").first()).toContainText("Saved", { timeout: 10_000 });

    await page.goto("/observatory");
    const savedPanel = page.getByTestId("saved-events-panel");
    await expect(savedPanel.getByTestId("saved-event-item")).toHaveCount(1);
    await expect(savedPanel.getByTestId("saved-event-reminder").first()).not.toBeEmpty();
    await savedPanel.getByTestId("saved-event-remove").click();
    await expect(savedPanel.getByTestId("saved-event-item")).toHaveCount(0);
    await expect(savedPanel).toContainText("No saved events yet");

    // --- Favorite from a catalog page appears in the observatory ---
    await page.goto("/catalog/moon");
    // Next.js keeps previously visited routes in hidden Activity boundaries and React can
    // briefly hold two nodes while hydrating; wait for the single live button before acting.
    const favoriteButtons = page.getByTestId("favorite-button");
    await expect(favoriteButtons).toHaveCount(1);
    await expect(favoriteButtons.first()).toHaveAttribute("aria-pressed", "false");
    await favoriteButtons.first().click();
    await expect(favoriteButtons.first()).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 });
    await page.goto("/observatory");
    await expect(page.getByTestId("favorite-item").first()).toContainText(/Moon/);

    // --- Settings: display name saves, redirects to the profile and survives a reload ---
    await page.goto("/observatory/settings");
    const nameInput = page.getByTestId("settings-display-name");
    await expect(nameInput).toHaveCount(1);
    // Both Edit Profile sections use the cream-yellow border; Cancel returns to the observatory.
    const settingsSections = page.locator("#settings > section");
    await expect(settingsSections).toHaveCount(2);
    for (const section of await settingsSections.all()) {
      await expect(section).toHaveCSS("border-top-color", "rgb(196, 179, 102)");
    }
    await page.getByTestId("settings-cancel").click();
    await expect(page).toHaveURL(/\/observatory\/?$/);
    await page.goto("/observatory/settings");
    await expect(page.getByTestId("settings-display-name")).toHaveCount(1);
    await nameInput.fill("E2E Stargazer");
    await page.getByTestId("settings-save").first().click();
    await expect(page).toHaveURL(/\/observatory\/?$/, { timeout: 10_000 });
    await expect(page.getByText("Settings saved")).toBeVisible({ timeout: 10_000 });
    // Wait for the router refresh to land (the greeting uses the new name) before a hard reload.
    const greeting = page.getByTestId("observatory-page").getByRole("heading", { level: 1 }).first();
    await expect(greeting).toContainText("E2E Stargazer", { timeout: 10_000 });
    await page.reload();
    await expect(greeting).toContainText("E2E Stargazer", { timeout: 15_000 });

    // Clicking the profile picture asks for confirmation before opening Edit Profile.
    await page.getByTestId("profile-avatar-trigger").click();
    const confirmDialog = page.getByRole("dialog").filter({ hasText: "Change profile picture?" });
    await expect(confirmDialog).toBeVisible();
    await expect(confirmDialog.getByRole("button", { name: "Yes" })).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(confirmDialog).toBeHidden();
    await page.getByTestId("profile-avatar-trigger").click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes" }).click();
    await expect(page).toHaveURL(/\/observatory\/settings$/);
  });
});
