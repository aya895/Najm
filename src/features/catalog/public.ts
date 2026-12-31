import type { CatalogObject } from "./types";

/**
 * Catalog object without quiz questions or answer keys — the only shape that may cross the
 * server → client boundary. Quiz content is fetched through server-authoritative RPCs/actions.
 */
export type PublicCatalogObject = Omit<CatalogObject, "quiz">;

export function toPublicObject(object: CatalogObject): PublicCatalogObject {
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(object)) {
    if (key === "quiz") continue; // answer keys never cross the server → client boundary
    rest[key] = value;
  }
  return rest as unknown as PublicCatalogObject;
}

export function toPublicCatalog(objects: readonly CatalogObject[]): PublicCatalogObject[] {
  return objects.map(toPublicObject);
}
