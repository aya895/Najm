import { Camera, ExternalLink } from "lucide-react";
import { cn } from "@/lib/class-names";
import type { CatalogImageCredit } from "../types";

/** Compact credit line for the bottom of an image card (full credit is in the title tooltip). */
export function ImageCreditBadge({
  credit,
  license,
  className,
}: {
  credit: string;
  license?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "pointer-events-none block truncate rounded-md bg-void/85 px-1.5 py-0.5 text-[10px] leading-4 text-ink-2",
        className,
      )}
      title={`Image: ${credit}${license ? ` · ${license}` : ""}`}
    >
      <Camera className="mr-1 inline size-3 align-[-2px]" aria-hidden="true" />
      {credit}
    </span>
  );
}

/** Full image credit with a link to the source file page, required next to large artwork. */
export function ImageCreditLine({ credit, className }: { credit: CatalogImageCredit | undefined; className?: string }) {
  if (!credit) {
    return <p className={cn("text-[11px] leading-4 text-muted", className)}>Image credit not recorded.</p>;
  }
  return (
    <p className={cn("text-[11px] leading-4 text-ink-2", className)}>
      <span className="text-muted">Image: </span>
      {credit.credit} · {credit.license} ·{" "}
      <a
        href={credit.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-cyan underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
      >
        Source file
        <ExternalLink className="size-3" aria-hidden="true" />
      </a>
    </p>
  );
}
