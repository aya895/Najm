import { BookMarked, Calculator, CircleSlash, Gauge, UserRound } from "lucide-react";
import { cn } from "@/lib/class-names";

export type ProvenanceKind = "calculated" | "curated" | "self-reported" | "unavailable" | "estimated";

const PROVENANCE_META: Record<ProvenanceKind, { label: string; icon: typeof Calculator; className: string }> = {
  calculated: {
    label: "Calculated",
    icon: Calculator,
    className: "bg-cyan/10 text-cyan",
  },
  curated: {
    label: "Curated",
    icon: BookMarked,
    className: "bg-iris/20 text-ink",
  },
  "self-reported": {
    label: "Self-reported",
    icon: UserRound,
    className: "bg-starlight/10 text-starlight",
  },
  estimated: {
    label: "Estimated",
    icon: Gauge,
    className: "bg-warning/10 text-warning",
  },
  unavailable: {
    label: "Unavailable",
    icon: CircleSlash,
    className: "bg-white/[0.04] text-muted",
  },
};

/**
 * Small labelled tag that tells the user where a value comes from.
 * Icon + text always accompany colour so provenance is never colour-only.
 */
export function ProvenanceTag({
  kind,
  label,
  className,
}: {
  kind: ProvenanceKind;
  /** Override the visible label while keeping the icon/colour of the kind. */
  label?: string;
  className?: string;
}) {
  const meta = PROVENANCE_META[kind];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium leading-4",
        meta.className,
        className,
      )}
      data-provenance={kind}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {label ?? meta.label}
    </span>
  );
}
