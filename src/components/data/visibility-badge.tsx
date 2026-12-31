import { CalendarClock, CircleCheck, CircleMinus, CircleX, Globe2, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/class-names";

export type VisibilityTone = "visible" | "partial" | "not-visible" | "global" | "daylight" | "neutral";

const TONE_META: Record<VisibilityTone, { icon: typeof CircleCheck; className: string }> = {
  visible: { icon: CircleCheck, className: "bg-success/10 text-success" },
  partial: { icon: TriangleAlert, className: "bg-warning/10 text-warning" },
  "not-visible": { icon: CircleX, className: "bg-white/[0.04] text-muted" },
  global: { icon: Globe2, className: "bg-cyan/10 text-cyan" },
  daylight: { icon: CalendarClock, className: "bg-warning/10 text-warning" },
  neutral: { icon: CircleMinus, className: "bg-white/[0.04] text-ink-2" },
};

export function visibilityToneForStatus(status: "visible" | "partial" | "not_visible" | "global"): VisibilityTone {
  if (status === "visible") return "visible";
  if (status === "partial") return "partial";
  if (status === "global") return "global";
  return "not-visible";
}

/**
 * Visibility pill: status is conveyed with an icon and text, never colour alone.
 * `tone` maps to the semantic palettes; `label` is the spoken/visible text.
 */
export function VisibilityBadge({
  tone,
  children,
  className,
  title,
}: {
  tone: VisibilityTone;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  const meta = TONE_META[tone];
  const Icon = meta.icon;
  return (
    <span
      title={title}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
        meta.className,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{children}</span>
    </span>
  );
}
