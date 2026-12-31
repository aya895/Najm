"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarHeart, ExternalLink, Film, ImageOff, Loader2, PlayCircle, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/data/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { updateProfileAction } from "../actions";
import { APOD_ARCHIVE_START, isSafeMediaUrl, type ApodPayload } from "@/lib/apod";
import type { ApodApiResponse } from "@/lib/apod-service";

function longDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

type Loaded =
  | { kind: "success"; payload: ApodPayload; cached: boolean; requestedDate: string }
  | { kind: "error"; code: string; message: string; requestedDate: string };

/**
 * Cosmic Birthday: shows the NASA Astronomy Picture of the Day *published for* the user's
 * birth date (never described as captured on that date). Handles every APOD outcome honestly:
 * image, video, other media, pre-archive dates (offers the archive start), missing images,
 * rate limits and provider failures. The archive starts 1995-06-16.
 */
export function CosmicBirthdayPanel({ birthDate }: { birthDate: string | null }) {
  const router = useRouter();
  const [dateInput, setDateInput] = React.useState(birthDate ?? "");
  const [requestedDate, setRequestedDate] = React.useState<string | null>(birthDate);
  const [loaded, setLoaded] = React.useState<Loaded | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [nonce, setNonce] = React.useState(0);
  const requestId = React.useRef(0);

  React.useEffect(() => {
    setDateInput(birthDate ?? "");
    setRequestedDate(birthDate);
  }, [birthDate]);

  React.useEffect(() => {
    if (!requestedDate) {
      setLoaded(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);
    let cancelled = false;
    const id = ++requestId.current;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/apod?date=${encodeURIComponent(requestedDate)}`, { signal: controller.signal });
        const data = (await res.json()) as ApodApiResponse;
        if (id !== requestId.current) return;
        if (!data || typeof data !== "object" || typeof data.ok !== "boolean") {
          throw new Error(`APOD request failed with ${res.status}`);
        }
        if (data.ok) setLoaded({ kind: "success", payload: data.payload, cached: data.cached, requestedDate });
        else setLoaded({ kind: "error", code: data.code, message: data.error, requestedDate });
      } catch {
        if (cancelled || (!timedOut && controller.signal.aborted) || id !== requestId.current) return;
        setLoaded({
          kind: "error",
          code: "provider",
          message:
            "NASA's APOD service is not responding right now. Check your connection, or open NASA's APOD website directly.",
          requestedDate,
        });
      } finally {
        window.clearTimeout(timeout);
        if (id === requestId.current) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [requestedDate, nonce]);

  const showDate = async (date: string, save: boolean) => {
    if (!date) {
      toast.error("Choose your birth date first.");
      return;
    }
    if (save && date !== birthDate) {
      setSaving(true);
      const result = await updateProfileAction({ birthDate: date });
      setSaving(false);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Birth date saved to your profile");
      router.refresh();
    }
    setLoaded(null);
    setRequestedDate(date);
  };

  const payload = loaded?.kind === "success" ? loaded.payload : null;
  const error = loaded?.kind === "error" ? loaded : null;

  return (
    <section
      className="surface-card surface-card-interactive cream-edge rounded-2xl p-5"
      aria-labelledby="cosmic-birthday-heading"
      data-testid="cosmic-birthday-panel"
    >
      <h2
        id="cosmic-birthday-heading"
        className="mt-1 flex items-center gap-2 font-display text-xl font-semibold text-ink"
      >
        <CalendarHeart className="size-5 text-cream" aria-hidden="true" /> The sky on the day you were born
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-ink-2">
        Enter your birth date to see the NASA Astronomy Picture of the Day{" "}
        <span className="font-medium text-ink">published on that date</span>. It may have been captured earlier. Archive
        starts {longDate(APOD_ARCHIVE_START)}.
      </p>

      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          void showDate(dateInput, true);
        }}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <label htmlFor="cosmic-birth-date" className="block text-xs font-medium text-ink-2">
            Birth date
          </label>
          <input
            id="cosmic-birth-date"
            type="date"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            min="1900-01-01"
            className="field-input"
            data-testid="cosmic-birth-date-input"
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          disabled={loading || saving || !dateInput}
          data-testid="cosmic-birth-submit"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="size-4" aria-hidden="true" />
          )}
          {saving ? "Saving…" : "Show my picture"}
        </Button>
      </form>

      <div className="mt-4" aria-live="polite">
        {loading && (
          <div className="space-y-2.5" aria-busy="true" data-testid="cosmic-birthday-loading">
            <Skeleton className="aspect-[16/10] w-full rounded-xl" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        )}

        {!loading && !requestedDate && (
          <EmptyState
            compact
            icon={CalendarHeart}
            title="No birth date saved yet"
            description="Add one above — it is optional and only used to look up this picture."
          />
        )}

        {!loading && error && (
          <div className="space-y-3" data-testid="cosmic-birthday-error" data-code={error.code}>
            <ErrorState
              title={
                error.code === "before_archive" ? "Before the APOD archive begins" : "Picture of the Day unavailable"
              }
              message={error.message}
              onRetry={error.code === "before_archive" ? undefined : () => setNonce((n) => n + 1)}
              retryLabel="Try again"
            />
            {error.code === "before_archive" && (
              <Button
                variant="secondary"
                onClick={() => void showDate(APOD_ARCHIVE_START, true)}
                data-testid="cosmic-birth-archive-start"
              >
                Show the first APOD ({longDate(APOD_ARCHIVE_START)})
              </Button>
            )}
            {error.code !== "before_archive" && error.requestedDate && (
              <a
                href="https://science.nasa.gov/astronomy-picture-of-the-day/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex text-sm font-medium text-cyan underline-offset-2 hover:underline"
                data-testid="cosmic-birthday-nasa-fallback"
              >
                Open NASA&apos;s APOD site
              </a>
            )}
          </div>
        )}

        {!loading && payload && (
          <article className="space-y-3" data-testid="cosmic-birthday-result" data-media-kind={payload.mediaKind}>
            <p
              className="rounded-xl bg-starlight/[0.07] px-3.5 py-2.5 text-sm leading-6 text-ink"
              data-testid="cosmic-birthday-wording"
            >
              Astronomy Picture of the Day for{" "}
              <strong className="font-semibold text-starlight">{longDate(payload.date)}</strong> — published on that
              date; it may have been captured earlier.
            </p>

            {payload.mediaKind === "image" && (isSafeMediaUrl(payload.url) || isSafeMediaUrl(payload.thumbnailUrl)) ? (
              <figure className="overflow-hidden rounded-xl bg-void">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={isSafeMediaUrl(payload.url) ? payload.url : (payload.thumbnailUrl as string)}
                  alt={`Astronomy Picture of the Day for ${longDate(payload.date)}: ${payload.title}`}
                  loading="lazy"
                  className="max-h-[420px] w-full object-cover"
                  data-testid="cosmic-birthday-image"
                />
              </figure>
            ) : payload.mediaKind === "image" ? (
              <div
                className="flex items-start gap-2.5 rounded-xl bg-abyss/50 p-3.5 text-sm leading-6 text-ink-2"
                data-testid="cosmic-birthday-missing-image"
              >
                <ImageOff className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
                <span>
                  NASA did not provide a displayable image URL for this date. The title and explanation are still shown
                  below, and you can open the original entry on NASA&apos;s site.
                </span>
              </div>
            ) : payload.mediaKind === "video" ? (
              <div className="overflow-hidden rounded-xl bg-void" data-testid="cosmic-birthday-video">
                {isSafeMediaUrl(payload.thumbnailUrl) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={payload.thumbnailUrl}
                    alt={`Thumbnail for ${payload.title}`}
                    loading="lazy"
                    className="w-full object-cover"
                  />
                )}
                <div className="flex items-start gap-2.5 p-3.5 text-sm leading-6 text-ink-2">
                  <Film className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                  <span>
                    This day&apos;s APOD is a video ({payload.mediaType}), not a still image.{" "}
                    {isSafeMediaUrl(payload.url) && (
                      <a
                        href={payload.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-cyan underline-offset-2 hover:underline"
                      >
                        Watch it here
                      </a>
                    )}
                  </span>
                </div>
              </div>
            ) : (
              <div
                className="flex items-start gap-2.5 rounded-xl bg-abyss/50 p-3.5 text-sm leading-6 text-ink-2"
                data-testid="cosmic-birthday-other"
              >
                <PlayCircle className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                <span>
                  This day&apos;s APOD uses an interactive or other media format ({payload.mediaType}) that cannot be
                  embedded here. Open it on NASA&apos;s site to explore it.
                </span>
              </div>
            )}

            <div>
              <h3 className="font-display text-lg font-semibold leading-6 text-ink" data-testid="cosmic-birthday-title">
                {payload.title}
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Published for {payload.date}
                {payload.copyright ? ` · © ${payload.copyright}` : ""}
                {loaded?.kind === "success" && loaded.cached ? "· from cache" : ""}
              </p>
              <p
                className="mt-2.5 whitespace-pre-line text-sm leading-6 text-ink-2"
                data-testid="cosmic-birthday-explanation"
              >
                {payload.explanation}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-3">
              <Button asChild variant="secondary" size="sm">
                <a href={payload.sourceUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-3.5" aria-hidden="true" /> Open on NASA&apos;s APOD
                </a>
              </Button>
              {payload.mediaKind === "image" && isSafeMediaUrl(payload.hdUrl) && (
                <Button asChild variant="ghost" size="sm">
                  <a href={payload.hdUrl} target="_blank" rel="noopener noreferrer">
                    High-resolution image <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNonce((n) => n + 1)}
                data-testid="cosmic-birthday-refresh"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" /> Reload
              </Button>
            </div>
          </article>
        )}
      </div>

      <p className="mt-4 text-[11px] leading-5 text-muted">
        Imagery and text courtesy of NASA&apos;s Astronomy Picture of the Day (APOD). Dates are publication dates, not
        capture dates.
      </p>
    </section>
  );
}
