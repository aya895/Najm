-- Najm — graceful APOD fallback cache.
--
-- The cache keeps per-date APOD payloads (the authoritative entry for each publication date).
-- The app may reuse a nearby cached date as a fallback when NASA's API is unreachable; the
-- payload always keeps its real date so the UI never mislabels the picture.

create index if not exists idx_apod_cache_fetched_at on public.apod_cache (fetched_at desc);
