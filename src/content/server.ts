import "server-only";

/**
 * Server-only entry point for the catalog content (objects + quiz answer keys).
 * Client Components must never import this file or `./catalog`; pass the quiz-free
 * `PublicCatalogObject` projection (`toPublicObject`) across the server/client boundary instead.
 */
export { CATALOG_OBJECTS, CATALOG_OBJECTS_BY_ID } from "./catalog";
