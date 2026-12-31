import Link from "next/link";
import { ArrowUpRight, Check, CircleCheck, Lock, Orbit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/class-names";
import type { PublicCatalogObject } from "../public";
import type { CatalogObjectStatus } from "../status";
import type { CatalogImageCredit } from "../types";
import { CategoryChip, CategoryIcon } from "./category-chip";
import { ImageCreditBadge } from "./image-credit";
import { ObjectArt } from "./object-art";

export function magnitudeShort(object: Pick<PublicCatalogObject, "magnitude">): string {
  return object.magnitude != null ? `mag ${object.magnitude.toFixed(1)}` : "mag varies";
}

export function StatusPill({ status, className }: { status: CatalogObjectStatus; className?: string }) {
  if (status === "unlocked") {
    return (
      <Badge variant="success" className={cn("bg-void/90", className)}>
        <Check className="size-3" aria-hidden="true" /> Unlocked
      </Badge>
    );
  }
  if (status === "available") {
    return (
      <Badge variant="cyan" className={cn("bg-void/90", className)}>
        <Orbit className="size-3" aria-hidden="true" /> Available
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className={cn("bg-void/90 text-ink-2", className)}>
      <Lock className="size-3" aria-hidden="true" /> Locked
    </Badge>
  );
}

/**
 * Catalog card:
 * - Locked cards show black-and-white imagery with a large, unmistakable lock icon.
 * - Every card displays a small category icon right before the object's name.
 */
export function ObjectCard({
  object,
  status,
  credit,
  bestScore,
  userLevel,
  userXp,
  priority = false,
  className,
}: {
  object: PublicCatalogObject;
  status: CatalogObjectStatus;
  credit?: CatalogImageCredit;
  bestScore?: number | null;
  /** Current signed-in user's level, shown on the card. */
  userLevel?: number;
  /** Current signed-in user's total XP, shown on the card. */
  userXp?: number;
  priority?: boolean;
  className?: string;
}) {
  const locked = status === "locked";
  return (
    <Link
      href={`/catalog/${object.id}`}
      data-testid="object-card"
      data-object-id={object.id}
      data-status={status}
      aria-label={`${object.name} — ${
        locked
          ? `locked, unlocks at Level ${object.requiredLevel}`
          : status === "unlocked"
            ? "unlocked"
            : "available, take challenge"
      }`}
      className={cn(
        "surface-card surface-card-interactive cream-edge group relative flex flex-col overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-deep">
        <ObjectArt
          src={object.image.src}
          alt={object.image.alt}
          priority={priority}
          className={cn(
            "transition-transform duration-500 ease-out group-hover:scale-105",
            locked && "grayscale contrast-110 opacity-45",
          )}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/85 via-transparent to-void/30"
          aria-hidden="true"
        />
        {locked && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="inline-flex size-16 items-center justify-center rounded-full bg-void/90 text-ink transition-transform duration-300 group-hover:scale-105">
              <Lock className="size-8" aria-hidden="true" />
            </span>
          </div>
        )}
        <div className="absolute left-3 top-3">
          <CategoryChip category={object.category} size="sm" />
        </div>
        <div className="absolute right-3 top-3">
          <StatusPill status={status} />
        </div>
        <ImageCreditBadge
          credit={credit?.credit ?? "See object sources"}
          license={credit?.license}
          className="absolute inset-x-3 bottom-2"
        />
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
        <p className={cn("line-clamp-2 text-sm leading-6", locked ? "text-muted" : "text-ink-2")}>{object.tagline}</p>

        <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 font-mono text-[11px] tabular-nums text-muted">
          <span>{magnitudeShort(object)}</span>
          <span aria-hidden="true">·</span>
          <span className="min-w-0 truncate">{object.distanceText}</span>
        </div>

        {userLevel != null && (
          <p
            className="flex items-center gap-1.5 text-[11px] font-medium text-cream-soft"
            data-testid="object-card-progress"
          >
            <span className="inline-flex size-4 items-center justify-center rounded-full bg-cream/15 font-mono text-[10px] font-semibold text-cream">
              {userLevel}
            </span>
            Your level {userLevel} · {(userXp ?? 0).toLocaleString("en-GB")} XP
          </p>
        )}

        <div className="mt-1 flex min-h-7 items-center justify-between gap-2 pt-3 text-[13px] font-medium">
          {locked ? (
            <span className="inline-flex items-center gap-1.5 text-ink-2">
              <Lock className="size-4 shrink-0 text-muted" aria-hidden="true" />
              Unlocks at Level {object.requiredLevel}
            </span>
          ) : status === "unlocked" ? (
            <span className="inline-flex items-center gap-1.5 text-success">
              <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
              <span className="text-ink-2">Unlocked{bestScore != null ? ` · best ${bestScore}/5` : ""}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-cyan">
              <Orbit className="size-3.5 shrink-0" aria-hidden="true" />
              Available · Take challenge
            </span>
          )}
          <ArrowUpRight
            className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}
