import { expect, test } from "@playwright/test";
import { pickTrackableLabel, viewportSize, visibleSkyLabels } from "./helpers";

test.describe("Sky explorer (/sky)", () => {
  test("shows the idealized clear-sky statement, category counts, layer toggles and the idealized popover", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && !/favicon|Download the React DevTools/.test(message.text())) {
        consoleErrors.push(message.text());
      }
    });

    await page.goto("/sky");
    await expect(page.getByTestId("sky-canvas-region")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("sky-explorer")).toHaveAttribute("data-webgl", "ok", { timeout: 20_000 });

    // Persistent wording (not only in a tooltip or hidden note).
    const statement = page.getByTestId("idealized-statement");
    await expect(statement).toBeVisible();
    await expect(statement).toContainText("Idealized clear-sky view");
    await expect(statement).toContainText("Light pollution and weather are not applied.");
    await expect(page.getByTestId("sky-hint")).toContainText("Drag to look around");
    await expect(page.getByTestId("sky-hint")).toContainText("Tap an object");
    // Guests on /sky only see Sign in — the header's Explore the Universe CTA is removed.
    await expect(page.getByRole("link", { name: /Explore the Universe/ })).toHaveCount(0);

    // Idealized badge popover explains what the view does and does not apply.
    await page.getByTestId("idealized-badge").click();
    const popover = page.getByRole("dialog").filter({ hasText: "About this view" });
    await expect(popover).toBeVisible();
    await expect(popover).toContainText("calculated positions, not a photograph");
    await expect(popover).toContainText("Light pollution, twilight, moonlight and weather never dim or hide anything here.");
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();

    // Category popover: 8 categories with counts, toggles change aria-checked.
    await page.getByTestId("sky-categories-trigger").click();
    const categoryRows = page.locator('[data-testid^="sky-category-"]');
    await expect(categoryRows).toHaveCount(8);
    await expect(page.getByTestId("sky-category-planets")).toContainText("7");
    await expect(page.getByTestId("sky-category-planets")).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("sky-category-planets").click();
    await expect(page.getByTestId("sky-category-planets")).toHaveAttribute("aria-checked", "false");
    await page.getByTestId("sky-category-planets").click();
    await expect(page.getByTestId("sky-category-planets")).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");

    // Layer toggles.
    const constellations = page.getByTestId("sky-toggle-constellations");
    await expect(constellations).toHaveAttribute("aria-pressed", "true");
    await constellations.click();
    await expect(constellations).toHaveAttribute("aria-pressed", "false");
    await constellations.click();
    await expect(constellations).toHaveAttribute("aria-pressed", "true");
    const labels = page.getByTestId("sky-toggle-labels");
    await labels.click();
    await expect(labels).toHaveAttribute("aria-pressed", "false");
    await labels.click();
    await expect(labels).toHaveAttribute("aria-pressed", "true");

    expect(consoleErrors).toEqual([]);
  });

  test("time dock drives the local clock: ±1h, slider, play/pause, date picker and Now", async ({ page }) => {
    await page.goto("/sky");
    await expect(page.getByTestId("sky-canvas-region")).toBeVisible({ timeout: 20_000 });

    const dockTime = page.getByTestId("time-dock-time");
    const localTime = page.getByTestId("sky-local-time");
    const localDate = page.getByTestId("sky-local-date");
    await expect(dockTime).toHaveText(/^\d{2}:\d{2}$/);

    const normalizedText = async (locator: typeof dockTime) =>
      ((await locator.textContent()) ?? "").replace(/\s+/g, " ").trim();
    const before = (await dockTime.innerText()).trim();
    const beforeHud = await normalizedText(localTime);
    await page.getByTestId("time-plus-1h").click();
    await expect(dockTime).not.toHaveText(before);
    const afterPlus = (await dockTime.innerText()).trim();
    expect(afterPlus).not.toBe(before);
    // The HUD clock follows the same instant.
    expect(await normalizedText(localTime)).not.toBe(beforeHud);

    await page.getByTestId("time-minus-1h").click();
    await expect(dockTime).toHaveText(before);

    // 5-minute slider snaps to the step and shows the wall-clock value.
    await page.getByTestId("time-slider").fill("720");
    await expect(dockTime).toHaveText("12:00");
    await page.getByTestId("time-slider").fill("100");
    await expect(dockTime).toHaveText("01:40");

    // Play advances one 5-minute step per tick (450 ms); pause stops it; Now returns to live time.
    await page.getByTestId("time-slider").fill("720");
    await expect(dockTime).toHaveText("12:00");
    await page.getByTestId("time-play").click();
    await expect(page.getByTestId("time-play")).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await dockTime.innerText()).trim(), { timeout: 5_000 }).not.toBe("12:00");
    await page.getByTestId("time-play").click();
    await expect(page.getByTestId("time-play")).toHaveAttribute("aria-pressed", "false");
    const pausedAt = (await dockTime.innerText()).trim();
    await page.waitForTimeout(1_000);
    await expect(dockTime).toHaveText(pausedAt);

    // Playback speed toggles cleanly between 1× and 2×.
    await expect(page.getByTestId("time-speed-1x")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("time-speed-2x").click();
    await expect(page.getByTestId("time-speed-2x")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("time-speed-1x")).toHaveAttribute("aria-pressed", "false");
    await page.getByTestId("time-speed-1x").click();
    await expect(page.getByTestId("time-speed-1x")).toHaveAttribute("aria-pressed", "true");

    // Date change keeps the wall-clock time and updates the HUD date.
    await page.getByTestId("time-slider").fill("1380");
    await expect(dockTime).toHaveText("23:00");
    await page.getByTestId("time-date").fill("2027-06-21");
    await expect(localDate).toContainText("2027");
    await expect(dockTime).toHaveText("23:00");
    await expect(localDate).toContainText("21 Jun 2027");

    // Now resets to the real current date/time (no longer June 2027) and stops playback.
    await page.getByTestId("time-now").click();
    await expect(localDate).not.toContainText("2027");
    await expect(dockTime).toHaveText(/^\d{2}:\d{2}$/);
    await expect(page.getByTestId("time-play")).toHaveAttribute("aria-pressed", "false");
  });

  test("Visible now lists all 25 objects; selecting a black hole explains it is not visually observable", async ({ page }) => {
    await page.goto("/sky");
    await expect(page.getByTestId("sky-canvas-region")).toBeVisible({ timeout: 20_000 });

    await page.getByTestId("sky-visible-now").click();
    const dialog = page.getByTestId("visible-now-dialog");
    await expect(dialog).toBeVisible();
    const items = dialog.locator('[data-testid$="-item"]');
    await expect(items).toHaveCount(25);
    const ids = await items.evaluateAll((elements) => elements.map((element) => element.getAttribute("data-object-id")));
    expect(new Set(ids).size).toBe(25);
    // The list always contains both horizon groups so results are not silently hidden.
    await expect(dialog.locator('[data-testid="sky-visible-now-above-group"]')).toBeVisible();
    await expect(dialog.locator('[data-testid="sky-visible-now-below-group"]')).toBeVisible();

    await dialog.locator('[data-object-id="sagittarius-a-star"]').click();
    await expect(dialog).toBeHidden();

    const panel = page.getByTestId("selected-object-panel");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("selected-object-name")).toHaveText("Sagittarius A*");
    await expect(page.getByTestId("black-hole-note")).toHaveText(
      "Not visually observable — marker shows the position of its host region/galaxy.",
    );
    await expect(page.getByTestId("selected-live-position")).toContainText("Altitude");
    await expect(page.getByTestId("selected-live-position")).toContainText("Azimuth");
    const practical = page.getByTestId("selected-practical");
    await expect(practical).toContainText("Not visible");
    await expect(practical).toContainText("Not visually observable");
    await expect(practical).not.toContainText("Estimate basis");
    await expect(page.getByTestId("selected-locked-notice")).toContainText("Unlocks at Level");
    await expect(page.getByTestId("selected-open-details")).toHaveAttribute("href", "/catalog/sagittarius-a-star");

    await page.getByTestId("selected-object-close").click();
    await expect(panel).toBeHidden();
    await expect(page.getByTestId("sky-hint")).toBeVisible();
  });

  test("keyboard look/zoom/reset and pointer drag/wheel move the sky camera", async ({ page }) => {
    await page.goto("/sky");
    const region = page.getByTestId("sky-canvas-region");
    await expect(region).toBeVisible({ timeout: 20_000 });
    // Wait until the scene has rendered labels inside the canvas region.
    await expect.poll(async () => (await visibleSkyLabels(page)).length, { timeout: 20_000 }).toBeGreaterThan(3);

    const viewport = viewportSize(page);
    const findLabel = async (text: string) => (await visibleSkyLabels(page)).find((label) => label.text === text);
    const initial = pickTrackableLabel(await visibleSkyLabels(page), viewport);
    expect(initial, "expected at least one trackable sky label in view").not.toBeNull();
    if (!initial) return;
    const tracked = initial.text;

    await region.focus();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(500);
    const afterLeft = await findLabel(tracked);
    expect(afterLeft, "label should still be in view after a small keyboard pan").toBeDefined();
    expect(Math.abs((afterLeft?.x ?? 0) - initial.x)).toBeGreaterThan(2);

    // Home resets the view.
    await page.keyboard.press("Home");
    await page.waitForTimeout(450);
    const afterHome = await findLabel(tracked);
    expect(afterHome).toBeDefined();
    expect(Math.abs((afterHome?.x ?? 0) - initial.x)).toBeLessThanOrEqual(4);
    expect(Math.abs((afterHome?.y ?? 0) - initial.y)).toBeLessThanOrEqual(4);

    // "+" zooms in: labels away from the centre shift.
    await page.keyboard.press("+");
    await page.waitForTimeout(450);
    const afterZoom = await findLabel(tracked);
    if (afterZoom) {
      expect(Math.abs(afterZoom.x - initial.x) + Math.abs(afterZoom.y - initial.y)).toBeGreaterThan(0.5);
    }
    await page.keyboard.press("-");
    await page.waitForTimeout(350);
    await page.keyboard.press("Home");
    await page.waitForTimeout(450);

    // Pointer drag rotates the view.
    const box = await region.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.42);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.48, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(550);
    const afterDrag = await findLabel(tracked);
    if (afterDrag) expect(Math.abs(afterDrag.x - initial.x)).toBeGreaterThan(2);

    // Wheel zooms the field of view.
    const beforeWheel = afterDrag;
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45);
    await page.mouse.wheel(0, -240);
    await page.waitForTimeout(450);
    const afterWheel = await findLabel(tracked);
    if (afterWheel && beforeWheel) {
      expect(Math.abs(afterWheel.x - beforeWheel.x) + Math.abs(afterWheel.y - beforeWheel.y)).toBeGreaterThan(0.5);
    } else if (beforeWheel) {
      // Label left the field of view because the zoom changed it.
      expect(afterWheel).toBeUndefined();
    }

    // Toolbar Reset view returns to the initial camera.
    await page.getByTestId("sky-reset-view").click();
    await page.waitForTimeout(500);
    const afterReset = await findLabel(tracked);
    expect(afterReset).toBeDefined();
    expect(Math.abs((afterReset?.x ?? 9999) - initial.x)).toBeLessThanOrEqual(6);
  });

  test("on a mobile viewport the toolbar stays reachable and the selected panel is a bottom sheet", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/sky");
    await expect(page.getByTestId("sky-canvas-region")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("sky-toolbar")).toBeVisible();
    const toolbar = await page.getByTestId("sky-toolbar").boundingBox();
    expect(toolbar).not.toBeNull();
    if (toolbar) {
      expect(toolbar.x).toBeGreaterThanOrEqual(0);
      expect(toolbar.x + toolbar.width).toBeLessThanOrEqual(390);
    }
    // HUD leaves room for the toolbar column.
    const statement = await page.getByTestId("idealized-statement").boundingBox();
    expect(statement).not.toBeNull();
    if (statement && toolbar) expect(statement.x + statement.width).toBeLessThanOrEqual(toolbar.x + 2);

    await page.getByTestId("sky-visible-now").click();
    await page.getByTestId("visible-now-dialog").locator('[data-object-id="moon"]').click();
    const panel = page.getByTestId("selected-object-panel");
    await expect(panel).toBeVisible();
    const panelBox = await panel.boundingBox();
    expect(panelBox).not.toBeNull();
    if (panelBox) {
      expect(panelBox.width).toBeGreaterThanOrEqual(380);
      expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(846);
      expect(panelBox.y).toBeGreaterThan(844 * 0.25);
    }
    await expect(page.getByTestId("selected-object-name")).toHaveText("The Moon");
  });

  test("without WebGL the fallback alert keeps all 25 objects and the time dock usable", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      // Simulate a browser that cannot create a WebGL context while keeping 2D canvas working.
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (typeof type === "string" && type.toLowerCase().includes("webgl")) return null;
        return (original as (...input: unknown[]) => unknown).call(this, type, ...args);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await page.goto("/sky");
    const fallback = page.getByTestId("sky-fallback");
    await expect(fallback).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("sky-explorer")).toHaveAttribute("data-webgl", "unavailable");

    const alert = fallback.getByRole("alert");
    await expect(alert).toContainText("The interactive 3D sky could not start on this device");
    await expect(alert).toContainText("did not provide a WebGL graphics context");
    await expect(fallback).toContainText("Idealized clear-sky view");
    await expect(fallback).toContainText("Light pollution and weather are not applied.");

    // Every catalog object is listed, including below-horizon ones and black holes.
    // Items live inside the "above" and "below" groups as `sky-fallback-{above,below}-item`.
    const fallbackItems = fallback.locator('[data-testid$="-item"]');
    await expect(fallbackItems).toHaveCount(25);
    const blackHole = fallbackItems.filter({ hasText: "Sagittarius A*" });
    await expect(blackHole).toContainText("Sagittarius A*");
    await expect(blackHole).toContainText("Not visually observable");
    const ids = await fallbackItems.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("data-object-id")),
    );
    expect(new Set(ids).size).toBe(25);
    await expect(fallback.getByTestId("sky-fallback-above-group")).toBeVisible();
    await expect(fallback.getByTestId("sky-fallback-below-group")).toBeVisible();

    // Time controls still work without the canvas.
    const dockTime = page.getByTestId("time-dock-time");
    const before = (await dockTime.innerText()).trim();
    await page.getByTestId("time-plus-1h").click();
    await expect(dockTime).not.toHaveText(before);
    await page.getByTestId("time-now").click();
  });
});
