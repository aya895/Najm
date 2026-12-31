import type { CatalogObject } from "@/features/catalog/types";

import { blackHoleObjects } from "./objects/black-holes";
import { constellationObjects } from "./objects/constellations";
import { galaxyObjects } from "./objects/galaxies";
import { nebulaObjects } from "./objects/nebulae";
import { otherObjects } from "./objects/other";
import { planetObjects } from "./objects/planets";
import { clusterObjects } from "./objects/star-clusters";
import { starObjects } from "./objects/stars";

const allObjects: CatalogObject[] = [
  ...planetObjects,
  ...starObjects,
  ...constellationObjects,
  ...nebulaObjects,
  ...galaxyObjects,
  ...clusterObjects,
  ...blackHoleObjects,
  ...otherObjects,
];

export const CATALOG_OBJECTS: CatalogObject[] = [...allObjects].sort((a, b) => a.sortOrder - b.sortOrder);

export const CATALOG_OBJECTS_BY_ID: Record<string, CatalogObject> = Object.fromEntries(
  CATALOG_OBJECTS.map((object) => [object.id, object]),
);
