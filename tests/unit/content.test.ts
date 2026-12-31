import { describe, expect, it } from "vitest";
import { CATALOG_OBJECTS, CATALOG_OBJECTS_BY_ID } from "@/content/catalog";
import { SOLAR_BODIES } from "@/features/catalog/types";
import { toPublicCatalog, toPublicObject } from "@/features/catalog/public";
import { EXPECTED_TIER_IDS, validateCatalogContent } from "../../scripts/validate-content";

describe("catalog content", () => {
  it("passes structural validation (images are added separately and checked by `npm run validate:content`)", () => {
    const result = validateCatalogContent(CATALOG_OBJECTS, { checkImages: false });
    expect(result.errors).toEqual([]);
    expect(result.stats.objects).toBe(25);
    expect(result.stats.questions).toBe(125);
    expect(result.warnings.filter((w) => /every correct answer/i.test(w))).toEqual([]);
  });

  it("has 25 objects in 8 categories with the approved counts", () => {
    expect(CATALOG_OBJECTS).toHaveLength(25);
    const byCategory: Record<string, number> = {};
    for (const object of CATALOG_OBJECTS) byCategory[object.category] = (byCategory[object.category] ?? 0) + 1;
    expect(byCategory).toEqual({
      planets: 7,
      stars: 3,
      constellations: 4,
      nebulae: 3,
      galaxies: 2,
      "star-clusters": 2,
      "black-holes": 2,
      other: 2,
    });
  });

  it("is sorted by sortOrder 1..25 with the approved unlock tiers", () => {
    const ordered = [...CATALOG_OBJECTS].sort((a, b) => a.sortOrder - b.sortOrder);
    ordered.forEach((object, index) => {
      expect(object.sortOrder).toBe(index + 1);
      expect(object.id).toBe(EXPECTED_TIER_IDS[index + 1]);
    });
    const byId = (id: string) => CATALOG_OBJECTS_BY_ID[id];
    expect(byId("moon").requiredLevel).toBe(1);
    expect(byId("jupiter").requiredLevel).toBe(1);
    expect(byId("sirius").requiredLevel).toBe(1);
    expect(byId("saturn").requiredLevel).toBe(2);
    expect(byId("orion").requiredLevel).toBe(2);
    expect(byId("sagittarius-a-star").requiredLevel).toBe(12);
    expect(byId("m87-black-hole").requiredLevel).toBe(12);
    expect(Object.values(CATALOG_OBJECTS_BY_ID).filter((o) => o.requiredLevel === 1).map((o) => o.id).sort()).toEqual([
      "jupiter",
      "moon",
      "sirius",
    ]);
  });

  it("gives every object exactly 5 well-formed questions with explanations and a mixed answer key", () => {
    for (const object of CATALOG_OBJECTS) {
      expect(object.quiz, object.id).toHaveLength(5);
      for (const q of object.quiz) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.trim().toLowerCase())).size).toBe(4);
        expect(q.explanation.trim().length).toBeGreaterThan(20);
        expect([0, 1, 2, 3]).toContain(q.correctIndex);
        expect(["easy", "medium"]).toContain(q.difficulty);
      }
      // Authored answer positions are not all identical (reduces “always pick B” guessing).
      expect(new Set(object.quiz.map((q) => q.correctIndex)).size, object.id).toBeGreaterThan(1);
    }
  });

  it("uses valid sky anchors, sources and image paths", () => {
    for (const object of CATALOG_OBJECTS) {
      expect(object.image.src, object.id).toBe(`/images/catalog/${object.id}.jpg`);
      expect(object.image.alt.length, object.id).toBeGreaterThan(15);
      expect(object.sources.length, object.id).toBeGreaterThan(0);
      for (const s of object.sources) expect(s.url, object.id).toMatch(/^https?:\/\//);
      if (object.sky.kind === "solar") {
        expect(SOLAR_BODIES).toContain(object.sky.body);
      } else {
        expect(object.sky.raDeg).toBeGreaterThanOrEqual(0);
        expect(object.sky.raDeg).toBeLessThan(360);
        expect(object.sky.decDeg).toBeGreaterThanOrEqual(-90);
        expect(object.sky.decDeg).toBeLessThanOrEqual(90);
      }
      // Documented history exists for the classical constellations, planets and bright stars where it is well recorded.
      if (["orion", "ursa-major", "cassiopeia", "scorpius", "jupiter", "saturn"].includes(object.id)) {
        expect(object.history?.trim().length ?? 0, object.id).toBeGreaterThan(60);
      }
    }
  });

  it("anchors the Sun and Moon to solar bodies and planets to their own body", () => {
    const solarExpected: Record<string, string> = {
      sun: "Sun",
      moon: "Moon",
      mercury: "Mercury",
      venus: "Venus",
      mars: "Mars",
      jupiter: "Jupiter",
      saturn: "Saturn",
      uranus: "Uranus",
      neptune: "Neptune",
    };
    for (const [id, body] of Object.entries(solarExpected)) {
      const anchor = CATALOG_OBJECTS_BY_ID[id].sky;
      expect(anchor.kind === "solar" && anchor.body).toBe(body);
    }
    // Fixed anchors for well-known deep sky objects are in the right ballpark (J2000 degrees).
    const orionNebula = CATALOG_OBJECTS_BY_ID["orion-nebula"].sky;
    expect(orionNebula.kind).toBe("fixed");
    if (orionNebula.kind === "fixed") {
      expect(orionNebula.raDeg).toBeGreaterThan(83);
      expect(orionNebula.raDeg).toBeLessThan(84);
      expect(orionNebula.decDeg).toBeLessThan(-5);
      expect(orionNebula.decDeg).toBeGreaterThan(-6);
    }
    const sgrA = CATALOG_OBJECTS_BY_ID["sagittarius-a-star"].sky;
    expect(sgrA.kind).toBe("fixed");
    if (sgrA.kind === "fixed") {
      expect(sgrA.raDeg).toBeGreaterThan(266.3);
      expect(sgrA.raDeg).toBeLessThan(266.5);
      expect(sgrA.decDeg).toBeLessThan(-29);
      expect(sgrA.decDeg).toBeGreaterThan(-29.3);
    }
  });

  it("contains no mojibake or replacement characters", () => {
    const json = JSON.stringify(CATALOG_OBJECTS);
    expect(json).not.toContain("\uFFFD");
    expect(json).not.toMatch(/Ã.|â€|Â°/);
  });

  it("keeps quiz answer keys out of the public projection", () => {
    const publicCatalog = toPublicCatalog(CATALOG_OBJECTS);
    expect(publicCatalog).toHaveLength(25);
    const json = JSON.stringify(publicCatalog);
    expect(json).not.toContain('"quiz"');
    expect(json).not.toContain("correctIndex");
    expect(json).not.toContain("explanation");
    expect(json).not.toContain("-q1");
    for (const item of publicCatalog) expect("quiz" in item).toBe(false);
    const single = toPublicObject(CATALOG_OBJECTS[0]);
    expect("quiz" in single).toBe(false);
    expect(single.name).toBe(CATALOG_OBJECTS[0].name);
  });
});
