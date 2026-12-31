import { expect, test } from "@playwright/test";
import {
  PASSWORD,
  answerQuiz,
  completeOnboarding,
  openQuizAndAcknowledge,
  register,
  registerAndOnboard,
  signIn,
  uniqueEmail,
} from "./helpers";

test.describe("Accounts, catalog gates and progression", () => {
  test("register → onboarding → observatory; catalog shows the Level 1 gate; protected routes behave", async ({ page }) => {
    await page.goto("/observatory");
    await expect(page).toHaveURL(/\/login/);

    const email = await register(page, { name: "Gate Tester" });
    await completeOnboarding(page);

    // Observatory hero: Level 1, Sky Novice, 0 XP, next unlock preview names the Level 2 pair.
    await expect(page.getByTestId("observatory-page")).toBeVisible();
    const hero = page.getByTestId("progress-hero");
    await expect(hero).toContainText(/level 1/i);
    await expect(page.getByTestId("level-title")).toHaveText("Sky Novice");
    await expect(page.getByTestId("total-xp")).toContainText("0 XP");
    await expect(page.getByTestId("next-unlock-preview")).toContainText("Saturn");
    await expect(page.getByTestId("next-unlock-preview")).toContainText("Orion");

    // Signed-in visitors are sent away from onboarding.
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/observatory$/);

    // Catalog: 25 objects, the 3 Level 1 objects available, the other 22 locked.
    await page.goto("/catalog");
    const cards = page.getByTestId("object-card");
    await expect(cards).toHaveCount(25);
    const statusById = async () =>
      cards.evaluateAll((elements) =>
        Object.fromEntries(
          elements.map((element) => [element.getAttribute("data-object-id"), element.getAttribute("data-status")]),
        ),
      );
    const statuses = await statusById();
    expect(statuses.moon).toBe("available");
    expect(statuses.jupiter).toBe("available");
    expect(statuses.sirius).toBe("available");
    expect(Object.values(statuses).filter((status) => status === "locked")).toHaveLength(22);

    const mercuryCard = page.locator('[data-testid="object-card"][data-object-id="mercury"]');
    await expect(mercuryCard).toContainText("Unlocks at Level 7");
    await expect(mercuryCard).toHaveAttribute("aria-label", "Mercury — locked, unlocks at Level 7");

    await page.getByTestId("status-filter-available").click();
    await expect(cards).toHaveCount(3);
    await page.getByTestId("status-filter-locked").click();
    await expect(cards).toHaveCount(22);
    await page.getByTestId("status-filter-all").click();
    await expect(cards).toHaveCount(25);

    await page.getByTestId("catalog-search").fill("sirius");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toHaveAttribute("data-object-id", "sirius");
    await page.getByTestId("catalog-search").fill("zzzz-no-match");
    await expect(cards).toHaveCount(0);
    await expect(page.getByText("No objects match these filters")).toBeVisible();
    await page.getByTestId("catalog-clear-filters").click();
    await expect(cards).toHaveCount(25);

    await page.getByTestId("category-chip-nebulae").click();
    await expect(cards).toHaveCount(3);
    await page.getByTestId("category-chip-all").click();
    await expect(cards).toHaveCount(25);

    // Locked detail: teaser and level gate only — no quiz, science, or challenge trigger.
    await page.goto("/catalog/mercury");
    const locked = page.getByTestId("locked-object-view");
    await expect(locked).toBeVisible();
    await expect(locked).toContainText("Locked · Unlocks at Level 7");
    await expect(locked).toContainText("Reach Level 7 to unlock this object");
    await expect(locked).toContainText("Available at your level");
    await expect(page.getByTestId("quiz-open-button")).toHaveCount(0);
    await expect(page.getByTestId("quiz-dialog")).toHaveCount(0);
    await expect(page.getByTestId("catalog-grid")).toHaveCount(0);

    // Available detail shows facts, visibility science and the challenge trigger.
    await page.goto("/catalog/jupiter");
    await expect(page.getByTestId("quiz-open-button")).toHaveText(/Take challenge/);
    await expect(page.getByText("Quick facts")).toBeVisible();

    // Sign out returns to guest state and protects the observatory again.
    await page.goto("/observatory");
    await page.getByTestId("sign-out-button").first().click();
    await expect(page).not.toHaveURL(/\/observatory/, { timeout: 15_000 });
    await page.goto("/observatory");
    await expect(page).toHaveURL(/\/login/);

    // Sign back in with the registered credentials.
    await signIn(page, email, PASSWORD);
    await expect(page).toHaveURL(/\/observatory/, { timeout: 20_000 });
    await expect(page.getByTestId("observatory-page")).toBeVisible();
  });

  test("quiz journey: first-pass notice, +100 XP and practice retake, Level 2 at 200 XP, failed attempt retry", async ({ page }) => {
    await registerAndOnboard(page, { name: "Quiz Tester" });

    // --- Moon: first pass (+100 XP, still Level 1) ---
    await page.goto("/catalog/moon");
    await expect(page.getByTestId("quiz-open-button")).toContainText("Take challenge");
    await page.getByTestId("quiz-open-button").click();
    const dialog = page.getByTestId("quiz-dialog");
    await expect(dialog).toBeVisible();
    const intro = dialog.getByTestId("quiz-intro");
    await expect(intro).toBeVisible();
    const notice = dialog.getByTestId("quiz-first-pass-notice");
    await expect(notice).toContainText("This quiz has 5 questions. Score 4/5 or higher to pass.");
    await expect(notice).toContainText("first pass");
    await expect(dialog.getByTestId("quiz-ack-button")).toHaveText("I understand — Start quiz");
    // Q1 is never shown or fetched before acknowledgement.
    await expect(dialog.getByTestId("quiz-question")).toHaveCount(0);
    await dialog.getByTestId("quiz-ack-button").click();
    await answerQuiz(page, "moon", "correct");

    const moonResult = dialog.getByTestId("quiz-result");
    await expect(moonResult).toBeVisible();
    await expect(moonResult).toHaveAttribute("data-passed", "true");
    await expect(moonResult.getByTestId("quiz-xp")).toContainText("+100 XP earned — first pass!");
    await expect(moonResult.getByTestId("quiz-xp")).toContainText("100 XP total");
    await expect(moonResult.getByTestId("quiz-levelup")).toHaveCount(0);
    await expect(moonResult.getByTestId("quiz-newly-available").locator("li")).toHaveCount(0);
    await expect(moonResult.getByTestId("quiz-new-badges")).toContainText("First Light");
    await expect(moonResult.getByTestId("quiz-review-item")).toHaveCount(5);
    await moonResult.getByTestId("quiz-done-button").click();
    await expect(dialog).toBeHidden();

    // --- Moon retake: practice only, no extra XP ---
    await expect(page.getByTestId("quiz-open-button")).toContainText("Review quiz");
    await openQuizAndAcknowledge(page);
    await answerQuiz(page, "moon", "correct");
    const retake = dialog.getByTestId("quiz-result");
    await expect(retake).toBeVisible();
    await expect(retake).toHaveAttribute("data-passed", "true");
    await expect(retake.getByTestId("quiz-xp")).toContainText("Practice only — no additional XP");
    await expect(retake.getByTestId("quiz-xp")).toContainText("100 XP total");
    await expect(retake.getByTestId("quiz-levelup")).toHaveCount(0);
    await expect(retake.getByRole("button", { name: /Retry quiz/ })).toHaveCount(0);
    await retake.getByTestId("quiz-done-button").click();
    await expect(dialog).toBeHidden();

    // --- Jupiter: 200 XP crosses into Level 2 and announces the 2 newly available objects ---
    await page.goto("/catalog/jupiter");
    await openQuizAndAcknowledge(page);
    await answerQuiz(page, "jupiter", "correct");
    const jupiterResult = dialog.getByTestId("quiz-result");
    await expect(jupiterResult).toBeVisible();
    await expect(jupiterResult).toHaveAttribute("data-passed", "true");
    await expect(jupiterResult.getByTestId("quiz-xp")).toContainText("+100 XP earned — first pass!");
    await expect(jupiterResult.getByTestId("quiz-xp")).toContainText("200 XP total");
    const levelUp = jupiterResult.getByTestId("quiz-levelup");
    await expect(levelUp).toBeVisible();
    await expect(levelUp).toContainText("Level 1 → Level 2");
    const newly = jupiterResult.getByTestId("quiz-newly-available").locator("li");
    await expect(newly).toHaveCount(2);
    const newlyText = (await newly.allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim()).join(" | ");
    expect(newlyText).toContain("Saturn");
    expect(newlyText).toContain("Orion");
    await expect(jupiterResult.getByRole("link", { name: /Saturn/ })).toHaveAttribute("href", "/catalog/saturn");
    await expect(jupiterResult.getByRole("link", { name: /Orion/ })).toHaveAttribute("href", "/catalog/orion");
    await jupiterResult.getByTestId("quiz-done-button").click();
    await expect(dialog).toBeHidden();

    // --- Orion: failed attempt gives no XP, shows Retry, and Retry returns to the intro ---
    await page.goto("/catalog/orion");
    await openQuizAndAcknowledge(page);
    await answerQuiz(page, "orion", "wrong");
    const orionResult = dialog.getByTestId("quiz-result");
    await expect(orionResult).toBeVisible();
    await expect(orionResult).toHaveAttribute("data-passed", "false");
    await expect(orionResult).toContainText("Not passed yet");
    await expect(orionResult.getByTestId("quiz-xp")).toContainText("No XP yet — pass with 4/5 or better to earn +100 XP");
    await expect(orionResult.getByTestId("quiz-xp")).toContainText("200 XP total");
    await expect(orionResult.getByTestId("quiz-levelup")).toHaveCount(0);
    await expect(orionResult.getByTestId("quiz-review-item")).toHaveCount(5);
    await orionResult.getByRole("button", { name: /Retry quiz/ }).click();
    await expect(dialog.getByTestId("quiz-intro")).toBeVisible();
    await expect(dialog.getByTestId("quiz-question")).toHaveCount(0);
    await expect(dialog.getByTestId("quiz-result")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Observatory reflects the 200 XP, Level 2 title and earned badges.
    await page.goto("/observatory");
    await expect(page.getByTestId("progress-hero")).toContainText(/level 2/i);
    await expect(page.getByTestId("level-title")).toHaveText("Night Watcher");
    await expect(page.getByTestId("total-xp")).toContainText("200 XP");
    await expect(page.getByTestId("badges-summary")).toContainText("2 of 7 earned");

    // Catalog gate moved: 5 available at Level 2 and Moon is now unlocked with its best score.
    await page.goto("/catalog");
    const statuses = await page.getByTestId("object-card").evaluateAll((elements) =>
      Object.fromEntries(
        elements.map((element) => [element.getAttribute("data-object-id"), element.getAttribute("data-status")]),
      ),
    );
    expect(statuses.moon).toBe("unlocked");
    expect(statuses.jupiter).toBe("unlocked");
    expect(statuses.sirius).toBe("available");
    expect(statuses.saturn).toBe("available");
    expect(statuses.orion).toBe("available");
    expect(Object.values(statuses).filter((status) => status === "locked")).toHaveLength(20);

    await page.goto("/catalog/moon");
    await expect(page.getByTestId("best-score")).toContainText("5/5");
    await expect(page.getByTestId("attempt-count")).toContainText("2");
  });

  test("duplicate registration and bad credentials show inline errors instead of crashing", async ({ page }) => {
    const email = uniqueEmail("dup");
    await register(page, { email });
    const origin = new URL(page.url()).origin;
    // Opening /register while signed in redirects, so use a fresh guest context for the duplicate attempt.
    const guestContext = await page.context().browser()!.newContext();
    const guest = await guestContext.newPage();
    try {
      await guest.goto(`${origin}/register`);
      await guest.getByTestId("register-name").fill("Duplicate Tester");
      await guest.getByTestId("register-email").fill(email);
      await guest.getByTestId("register-password").fill(PASSWORD);
      await guest.getByTestId("register-submit").click();
      await expect(guest.getByTestId("auth-error")).toBeVisible({ timeout: 15_000 });
      await expect(guest.getByTestId("auth-error")).toContainText("already exists");
      await expect(guest).toHaveURL(/\/register/);

      await guest.goto(`${origin}/login`);
      await guest.getByTestId("login-email").fill(email);
      await guest.getByTestId("login-password").fill("WrongPassword!999");
      await guest.getByTestId("login-submit").click();
      await expect(guest.getByTestId("auth-error")).toBeVisible({ timeout: 15_000 });
      await expect(guest).toHaveURL(/\/login/);
    } finally {
      await guestContext.close();
    }
  });
});
