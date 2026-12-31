import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Lock, Orbit } from "lucide-react";
import { Reveal } from "@/components/fx/reveal";
import { CatalogIllustration } from "@/components/illustrations/astronomy-illustration";
import { CategoryChip, CategoryIcon } from "@/features/catalog/components/category-chip";
import type { PublicCatalogObject } from "@/features/catalog/public";
import type { CatalogObjectStatus } from "@/features/catalog/status";
import type { CatalogImageCredit } from "@/features/catalog/types";
import { magnitudeShort } from "@/features/catalog/components/object-card";
import { cn } from "@/lib/class-names";

export type FeaturedObject = {
  object: PublicCatalogObject;
  status: CatalogObjectStatus;
  credit?: CatalogImageCredit;
};

/**
 * Four editorially featured discoveries rendered with bespoke astronomy illustrations
 * on the landing page (real NASA/partner photographs live on each object's detail page).
 */
export function FeaturedDiscoveries({ items, signedIn = false }: { items: FeaturedObject[]; signedIn?: boolean }) {
  return (
    <section aria-labelledby="featured-heading" className="pt-14 lg:pt-18">
      <Reveal className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="featured-heading"
            className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.35rem]"
          >
            Featured discoveries
          </h2>
        </div>
        {signedIn ? (
          <Link
            href="/catalog"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            See all 25 objects <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Sign up to unlock all 25 <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </Reveal>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Begin with the Moon, Jupiter, and Sirius — then unlock two new worlds with every level you earn.
      </p>

      <ul className="mt-6 grid list-none gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map(({ object, status }, index) => {
          const locked = status === "locked";
          const href = signedIn
            ? `/catalog/${object.id}`
            : `/login?next=${encodeURIComponent(`/catalog/${object.id}`)}`;
          return (
            <Reveal key={object.id} as="li" delay={index * 0.06}>
              <Link
                href={href}
                data-testid="featured-object-card"
                data-object-id={object.id}
                data-status={status}
                className="surface-card surface-card-interactive cream-edge group relative flex h-full flex-col overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-void">
                  <CatalogIllustration
                    objectId={object.id}
                    category={object.category}
                    locked={locked}
                    className="transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-void/20"
                    aria-hidden="true"
                  />
                  {locked && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="inline-flex size-16 items-center justify-center rounded-full bg-void/80 text-ink">
                        <Lock className="size-7" aria-hidden="true" />
                      </span>
                    </span>
                  )}
                  <span className="absolute left-3 top-3">
                    <CategoryChip category={object.category} size="sm" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3
                    className={cn(
                      "flex items-center gap-2 font-sans text-base font-semibold leading-6",
                      locked ? "text-ink-2" : "text-ink",
                    )}
                  >
                    <CategoryIcon category={object.category} className="size-4" />
                    <span className="truncate">{object.name}</span>
                  </h3>
                  <p
                    className={cn("line-clamp-2 font-display text-sm leading-6", locked ? "text-muted" : "text-ink-2")}
                  >
                    {object.tagline}
                  </p>
                  <p className="mt-auto pt-1 font-mono text-[11px] tabular-nums text-muted">
                    {magnitudeShort(object)} · {object.distanceText}
                  </p>
                  <div className="flex min-h-8 items-center gap-2 pt-3 text-[13px] font-medium">
                    {locked ? (
                      <span className="inline-flex items-center gap-1.5 text-ink-2">
                        <Lock className="size-4 text-muted" aria-hidden="true" /> Unlocks at Level {object.requiredLevel}
                      </span>
                    ) : status === "unlocked" ? (
                      <span className="inline-flex items-center gap-1.5 text-success">
                        <Check className="size-4" aria-hidden="true" /> <span className="text-ink-2">Unlocked</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-cyan">
                        {signedIn && <Orbit className="size-3.5" aria-hidden="true" />}{" "}
                        {signedIn ? "Available · Take quiz" : "Sign in to explore"}
                      </span>
                    )}
                    <ArrowUpRight
                      className="ml-auto size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
