import { expect, test } from "@playwright/test";

test.describe("Guest experience", () => {
  test("landing page renders the hero, featured discoveries, upcoming events and CTAs", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && !/favicon|Download the React DevTools/.test(message.text())) {
        consoleErrors.push(message.text());
      }
    });

    await page.goto("/");
    await expect(page.getByTestId("landing-page")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("The night sky,");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("honestly explained.");
    await expect(page.getByTestId("hero-visual")).toBeVisible();
    // The hero CTAs repeat in the header and closing band, so assert on the first (hero) instance.
    await expect(page.getByRole("link", { name: /Explore the Universe/ }).first()).toHaveAttribute("href", "/sky");
    await expect(page.getByRole("link", { name: "Browse the catalog" }).first()).toHaveAttribute("href", "/catalog");
    await expect(page.getByRole("link", { name: "Create a free account" }).first()).toHaveAttribute("href", "/register");

    // Featured discoveries: starter trio available, Saturn locked at Level 2 for guests.
    const featured = page.getByTestId("featured-object-card");
    await expect(featured).toHaveCount(4);
    const featuredStates = await featured.evaluateAll((elements) =>
      Object.fromEntries(
        elements.map((element) => [element.getAttribute("data-object-id"), element.getAttribute("data-status")]),
      ),
    );
    expect(featuredStates).toEqual({ moon: "available", jupiter: "available", sirius: "available", saturn: "locked" });
    const saturn = page.locator('[data-testid="featured-object-card"][data-object-id="saturn"]');
    await expect(saturn).toContainText("Unlocks at Level 2");
    await expect(saturn).toHaveAttribute("href", "/login?next=%2Fcatalog%2Fsaturn");

    // Coming up for guests: three London events; other cities require signing in.
    const upcoming = page.getByTestId("landing-upcoming");
    await expect(upcoming).toBeVisible();
    await expect(upcoming.getByTestId("landing-events-list").locator("li")).toHaveCount(3);
    await expect(upcoming.getByRole("link", { name: "All events" })).toHaveAttribute("href", "/events");
    const lockedLocation = upcoming.getByTestId("location-pill");
    await expect(lockedLocation).toHaveAttribute("data-locked", "true");
    await expect(lockedLocation).toContainText("London (default location)");
    await expect(upcoming.getByTestId("landing-event-visibility").first()).toBeVisible();
    await expect(upcoming).not.toContainText("Set your location to see visibility");

    // Educational sections explain the calculation-vs-estimate split.
    await expect(page.getByRole("heading", { name: /From a first glance to a sky you know/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Idealized view with real visibility/i })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("guest catalog: 25 objects, locked details expose no quiz, guest challenge prompts sign-in", async ({ page }) => {
    await page.goto("/catalog");
    const cards = page.getByTestId("object-card");
    await expect(cards).toHaveCount(25);
    const statuses = await cards.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("data-status")),
    );
    expect(statuses.filter((status) => status === "available")).toHaveLength(3);
    expect(statuses.filter((status) => status === "locked")).toHaveLength(22);

    // Locked detail for a guest: gated view with account CTAs and no challenge trigger.
    await page.goto("/catalog/mercury");
    const locked = page.getByTestId("locked-object-view");
    await expect(locked).toBeVisible();
    await expect(locked).toContainText("Reach Level 7 to unlock this object");
    await expect(locked.getByRole("link", { name: "Create free account" })).toHaveAttribute(
      "href",
      "/register?next=%2Fcatalog%2Fmercury",
    );
    await expect(locked.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fcatalog%2Fmercury");
    await expect(page.getByTestId("quiz-open-button")).toHaveCount(0);

    // Available detail for a guest: full science page, but the challenge asks the visitor to sign in.
    await page.goto("/catalog/moon");
    await expect(page.getByTestId("quiz-open-button")).toContainText("Take challenge");
    const quizButton = page.getByTestId("quiz-open-button");
    await quizButton.scrollIntoViewIfNeeded();
    await quizButton.click();
    const guestDialog = page.getByTestId("quiz-guest-dialog");
    await expect(guestDialog).toBeVisible();
    await expect(guestDialog).toContainText("Sign in to take this challenge");
    await expect(guestDialog.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fcatalog%2Fmoon");
    await page.keyboard.press("Escape");
    await expect(guestDialog).toBeHidden();
  });

  test("guest featured objects and event details send visitors to sign in", async ({ page }) => {
    await page.goto("/");
    const featured = page.locator('[data-testid="featured-object-card"][data-object-id="moon"]');
    await expect(featured).toHaveAttribute("href", "/login?next=%2Fcatalog%2Fmoon");
    await featured.click();
    await expect(page).toHaveURL(/\/login\?next=%2Fcatalog%2Fmoon/);
    await expect(page.getByTestId("login-form")).toBeVisible();

    await page.goto("/events");
    const eventCard = page.getByTestId("event-card").first();
    await expect(eventCard).toBeVisible({ timeout: 20_000 });
    const link = eventCard.locator("a").first();
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^\/login\?next=%2Fevents%2F/);
    await link.click();
    await expect(page).toHaveURL(/\/login\?next=%2Fevents%2F/);
    await expect(page.getByTestId("login-form")).toBeVisible();

    // Direct guest visits to an event detail URL are redirected to sign in too.
    const eventPath = decodeURIComponent(href!.split("next=")[1]);
    await page.goto(eventPath);
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test("unknown catalog object and unknown route render the styled not-found page", async ({ page }) => {
    await page.goto("/catalog/not-a-real-object");
    const notFound = page.getByTestId("not-found");
    await expect(notFound).toBeVisible();
    await expect(page.getByRole("link", { name: /Browse the catalog/ }).first()).toBeVisible();

    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId("not-found")).toBeVisible();
  });

  test("guest login with invalid credentials shows an inline error and stays on the page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByTestId("login-form")).toBeVisible();
    await page.getByTestId("login-email").fill("nobody@example.com");
    await page.getByTestId("login-password").fill("WrongPassword!123");
    await page.getByTestId("login-submit").click();
    const error = page.getByTestId("auth-error");
    await expect(error).toBeVisible({ timeout: 15_000 });
    await expect(error).toContainText("Incorrect e-mail or password.");
    await expect(page).toHaveURL(/\/login/);
  });

  test("app icons are served and confirmation errors show a helpful notice", async ({ page, request }) => {
    const html = await (await request.get("/")).text();
    expect(html).toMatch(/<link rel="icon"[^>]*href="\/favicon\.ico[^"]*"/);
    expect(html).toMatch(/<link rel="icon"[^>]*href="\/icon\.png[^"]*"/);
    expect(html).toMatch(/<link rel="apple-touch-icon"[^>]*href="\/apple-icon\.png[^"]*"/);

    for (const [path, contentType] of [
      ["/favicon.ico", "image/x-icon"],
      ["/icon.png", "image/png"],
      ["/apple-icon.png", "image/png"],
    ] as const) {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain(contentType);
      expect((await response.body()).byteLength).toBeGreaterThan(100);
    }

    await page.goto("/login?error=confirmation&next=%2Fobservatory");
    await expect(page.getByTestId("auth-notice")).toContainText("confirmation link is invalid or has expired");
    await expect(page.getByTestId("login-form")).toBeVisible();
  });
});
