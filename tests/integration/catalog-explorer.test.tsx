// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATALOG_OBJECTS } from "@/content/catalog";
import { IMAGE_CREDITS } from "@/content/image-credits";
import { CatalogExplorer } from "@/features/catalog/components/catalog-explorer";
import { EMPTY_CATALOG_FILTERS } from "@/features/catalog/filters";
import { toPublicCatalog } from "@/features/catalog/public";

const objects = toPublicCatalog(CATALOG_OBJECTS);

function renderExplorer(overrides: Partial<React.ComponentProps<typeof CatalogExplorer>> = {}) {
  return render(
    <CatalogExplorer
      objects={objects}
      credits={IMAGE_CREDITS}
      level={1}
      unlockedIds={[]}
      bestScores={{}}
      initialFilters={EMPTY_CATALOG_FILTERS}
      {...overrides}
    />,
  );
}

describe("CatalogExplorer", () => {
  it("shows all 25 objects at Level 1 with 3 available and 22 locked cards", () => {
    renderExplorer();
    const cards = screen.getAllByTestId("object-card");
    expect(cards).toHaveLength(25);

    const available = cards.filter((card) => card.getAttribute("data-status") === "available");
    const locked = cards.filter((card) => card.getAttribute("data-status") === "locked");
    expect(available.map((card) => card.getAttribute("data-object-id"))).toEqual(["moon", "jupiter", "sirius"]);
    expect(locked).toHaveLength(22);

    for (const card of available) expect(card).toHaveTextContent("Available · Take challenge");
    const mercury = screen.getAllByTestId("object-card").find((card) => card.getAttribute("data-object-id") === "mercury");
    expect(mercury).toHaveAttribute("data-status", "locked");
    expect(mercury).toHaveTextContent("Unlocks at Level 7");
    expect(mercury).toHaveAttribute("aria-label", "Mercury — locked, unlocks at Level 7");
    expect(screen.getByTestId("catalog-results-count")).toHaveTextContent("Showing 25 of 25 objects");
  });

  it("filters by status, search and category chips, and restores the full grid when cleared", () => {
    renderExplorer();

    fireEvent.click(screen.getByTestId("status-filter-available"));
    expect(screen.getAllByTestId("object-card")).toHaveLength(3);
    fireEvent.click(screen.getByTestId("status-filter-locked"));
    expect(screen.getAllByTestId("object-card")).toHaveLength(22);
    fireEvent.click(screen.getByTestId("status-filter-unlocked"));
    expect(screen.queryAllByTestId("object-card")).toHaveLength(0);
    expect(screen.getByText("No objects match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("catalog-clear-filters"));
    expect(screen.getAllByTestId("object-card")).toHaveLength(25);

    const search = screen.getByTestId("catalog-search");
    fireEvent.change(search, { target: { value: "sirius" } });
    expect(screen.getAllByTestId("object-card")).toHaveLength(1);
    expect(screen.getByTestId("object-card")).toHaveAttribute("data-object-id", "sirius");

    fireEvent.change(search, { target: { value: "zzzz" } });
    expect(screen.queryAllByTestId("object-card")).toHaveLength(0);
    const empty = screen.getByText("No objects match these filters").closest("div");
    expect(empty?.textContent).toContain("zzzz");
    fireEvent.click(screen.getByTestId("catalog-clear-filters"));
    expect(screen.getAllByTestId("object-card")).toHaveLength(25);

    fireEvent.click(screen.getByTestId("category-chip-nebulae"));
    expect(screen.getAllByTestId("object-card")).toHaveLength(3);
    for (const card of screen.getAllByTestId("object-card")) {
      expect(card).toHaveAttribute("data-status", "locked");
    }
    // Chip counts stay faceted while the category filter is active.
    expect(screen.getByTestId("category-chip-galaxies")).toHaveTextContent("2");
  });

  it("shows the unlocked state with best score and counts unlocked cards per status", () => {
    renderExplorer({
      unlockedIds: ["moon"],
      bestScores: { moon: 5 },
    });

    const moonCards = screen.getAllByTestId("object-card").filter((card) => card.getAttribute("data-object-id") === "moon");
    expect(moonCards).toHaveLength(1);
    expect(moonCards[0]).toHaveAttribute("data-status", "unlocked");
    expect(moonCards[0]).toHaveTextContent("Unlocked · best 5/5");

    fireEvent.click(screen.getByTestId("status-filter-unlocked"));
    expect(screen.getAllByTestId("object-card")).toHaveLength(1);
    expect(screen.getByTestId("object-card")).toHaveAttribute("data-object-id", "moon");

    fireEvent.click(screen.getByTestId("status-filter-available"));
    const availableIds = screen.getAllByTestId("object-card").map((card) => card.getAttribute("data-object-id"));
    expect(availableIds).toEqual(["jupiter", "sirius"]);
  });

  it("raises the gate with the level: Level 2 makes 5 objects available", () => {
    renderExplorer({ level: 2 });
    const available = screen
      .getAllByTestId("object-card")
      .filter((card) => card.getAttribute("data-status") === "available")
      .map((card) => card.getAttribute("data-object-id"));
    expect(available).toEqual(["moon", "jupiter", "sirius", "saturn", "orion"]);
    expect(screen.getAllByTestId("object-card").length).toBe(25);
  });

  it("supports initial filters from the URL query", () => {
    renderExplorer({ initialFilters: { q: "", category: "planets", status: "available" } });
    const cards = screen.getAllByTestId("object-card");
    // At Level 1 the only available planet is Jupiter (Moon is in the "other" category; Sirius is a star).
    expect(cards.map((card) => card.getAttribute("data-object-id"))).toEqual(["jupiter"]);
    const grid = screen.getByTestId("catalog-grid");
    expect(within(grid).queryByText(/Unlocks at Level/)).not.toBeInTheDocument();
  });
});
