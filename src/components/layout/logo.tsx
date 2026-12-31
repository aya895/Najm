import { cn } from "@/lib/class-names";

/** Najm mark: an ecliptic ring around a celestial body. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" role="img" aria-label="Najm" className={cn("size-8", className)}>
      <circle cx="20" cy="20" r="18.5" fill="#171a38" stroke="rgba(140,164,202,0.42)" strokeWidth="1" />
      <ellipse
        cx="20"
        cy="20"
        rx="13.5"
        ry="5.2"
        fill="none"
        stroke="#8ca4ca"
        strokeWidth="1.3"
        transform="rotate(-24 20 20)"
        opacity="0.95"
      />
      <circle cx="20" cy="20" r="5" fill="#c4b366" />
      <circle cx="18.4" cy="18.4" r="1.9" fill="#f7f2ee" opacity="0.72" />
      <circle cx="30.5" cy="13" r="1.4" fill="#f7f2ee" />
      <circle cx="10" cy="27" r="1.2" fill="#a9bede" />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="font-display text-[18px] font-semibold leading-none tracking-[-0.015em] text-ink">Najm</span>
      )}
    </span>
  );
}
