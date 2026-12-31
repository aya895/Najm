"use client";

import * as React from "react";

type StarParticle = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  rot: number;
  color: string;
};

const SPARKLE_COLORS = ["#f7f2ee", "#8ca4ca", "#538dca", "#a9bede"];

/**
 * Lightweight interaction sparkle overlay: emits a subtle cluster of tiny 4-point stars
 * whenever the user clicks a button, link, or interactive control.
 * Respects `prefers-reduced-motion` and never intercepts pointer events.
 */
export function StarBurstOverlay() {
  const [particles, setParticles] = React.useState<StarParticle[]>([]);
  const idRef = React.useRef(0);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      // Trigger gently on interactive elements only (skip canvas drag on sky dome).
      const interactive = target.closest("button, a[href], [role='button'], [role='switch'], [role='tab']");
      if (!interactive) return;

      const x = event.clientX;
      const y = event.clientY;
      const count = 6;
      const batch: StarParticle[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const dist = 16 + Math.random() * 20;
        batch.push({
          id: ++idRef.current,
          x,
          y,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          size: 7 + Math.random() * 5,
          rot: Math.round(45 + Math.random() * 90),
          color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
        });
      }
      setParticles((prev) => [...prev.slice(-24), ...batch]);
      const batchIds = new Set(batch.map((p) => p.id));
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !batchIds.has(p.id)));
      }, 650);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  if (particles.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      {particles.map((p) => (
        <svg
          key={p.id}
          viewBox="0 0 16 16"
          width={p.size}
          height={p.size}
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              "--dx": `${p.dx}px`,
              "--dy": `${p.dy}px`,
              "--rot": `${p.rot}deg`,
              animation: "sparkle-pop 580ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
            } as React.CSSProperties
          }
          className="fixed -translate-x-1/2 -translate-y-1/2"
        >
          <path d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" fill={p.color} />
        </svg>
      ))}
    </div>
  );
}
