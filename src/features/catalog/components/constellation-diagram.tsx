import constellationsJson from "@/content/sky/constellations.json";
import starsJson from "@/content/sky/stars.json";
import { cn } from "@/lib/class-names";

type ConstellationRaw = {
  id: string;
  name: string;
  segs: [number, number][][];
};

type StarRaw = {
  hip: number;
  ra: number;
  dec: number;
  mag: number;
  bv: number;
  name: string | null;
  con: string;
};

const CATALOG_TO_IAU: Record<string, { id: string; con: string; subtitle: string; maxLabelMag: number }> = {
  orion: { id: "Ori", con: "Ori", subtitle: "The Hunter — shoulders, three-star belt, and feet", maxLabelMag: 2.3 },
  "ursa-major": {
    id: "UMa",
    con: "UMa",
    subtitle: "The Great Bear — featuring the Big Dipper bowl & handle",
    maxLabelMag: 2.6,
  },
  cassiopeia: { id: "Cas", con: "Cas", subtitle: "The Queen — iconic five-star W / M zig-zag", maxLabelMag: 3.4 },
  scorpius: { id: "Sco", con: "Sco", subtitle: "The Scorpion — anchored by red supergiant Antares", maxLabelMag: 2.9 },
};

function normalizeRaDeg(ra: number): number {
  return ((ra % 360) + 360) % 360;
}

function unwrapDeltaDeg(ra: number, refRa: number): number {
  return ((((ra - refRa) % 360) + 540) % 360) - 180;
}

function circularMeanRa(ras: number[]): number {
  let sx = 0;
  let sy = 0;
  for (const ra of ras) {
    const rad = (ra * Math.PI) / 180;
    sx += Math.cos(rad);
    sy += Math.sin(rad);
  }
  return normalizeRaDeg((Math.atan2(sy, sx) * 180) / Math.PI);
}

/**
 * Constellation anatomy-style diagram built directly from the real J2000 IAU stick-figure
 * segments and Hipparcos star positions bundled in `src/content/sky/`.
 */
export function ConstellationDiagram({
  objectId,
  name,
  className,
}: {
  objectId: string;
  name: string;
  className?: string;
}) {
  const mapping = CATALOG_TO_IAU[objectId];
  if (!mapping) return null;

  const constellations = constellationsJson as ConstellationRaw[];
  const stars = starsJson as StarRaw[];
  const record = constellations.find((c) => c.id === mapping.id);
  if (!record) return null;

  // Gather all line vertices to compute the bounding box with RA wraparound handling.
  const allPts = record.segs.flat();
  const refRa = circularMeanRa(allPts.map(([ra]) => ra));
  const avgDec = allPts.reduce((sum, [, dec]) => sum + dec, 0) / Math.max(1, allPts.length);
  const cosDec = Math.max(0.25, Math.cos((avgDec * Math.PI) / 180));

  const project = (ra: number, dec: number) => ({
    x: -unwrapDeltaDeg(ra, refRa) * cosDec, // East left (matches looking up at the sky)
    y: -dec,
  });

  const projectedVerts = allPts.map(([ra, dec]) => project(ra, dec));
  const xs = projectedVerts.map((p) => p.x);
  const ys = projectedVerts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const width = 680;
  const height = 420;
  const padX = 76;
  const padY = 58;
  const spanX = Math.max(1e-3, maxX - minX);
  const spanY = Math.max(1e-3, maxY - minY);
  const scale = Math.min((width - padX * 2) / spanX, (height - padY * 2) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;

  const toSvg = (ra: number, dec: number) => {
    const p = project(ra, dec);
    return {
      x: offsetX + (p.x - minX) * scale,
      y: offsetY + (p.y - minY) * scale,
    };
  };

  // Unique segment vertices rendered as pattern nodes.
  const nodeMap = new Map<string, { x: number; y: number; ra: number; dec: number }>();
  for (const [ra, dec] of allPts) {
    const key = `${ra.toFixed(2)},${dec.toFixed(2)}`;
    if (!nodeMap.has(key)) {
      const svgPt = toSvg(ra, dec);
      nodeMap.set(key, { x: svgPt.x, y: svgPt.y, ra, dec });
    }
  }
  const nodes = Array.from(nodeMap.values());

  // Named bright stars inside this constellation.
  const namedStars = stars
    .filter((s) => s.con === mapping.con && s.name && s.mag <= mapping.maxLabelMag)
    .map((s) => {
      const pt = toSvg(s.ra, s.dec);
      const inFrame = pt.x > 26 && pt.x < width - 26 && pt.y > 22 && pt.y < height - 22;
      return { ...s, x: pt.x, y: pt.y, inFrame };
    })
    .filter((s) => s.inFrame)
    .slice(0, 10);

  return (
    <figure
      className={cn("overflow-hidden rounded-2xl bg-abyss/50 p-4 sm:p-5", className)}
      data-testid="constellation-diagram"
      data-constellation={objectId}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="mt-0.5 font-display text-lg font-semibold text-ink">{name} constellation anatomy</h3>
        </div>
        <span className="rounded-full bg-abyss/80 px-2.5 py-0.5 font-mono text-[11px] text-ink-2">
          IAU pattern · J2000
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-void">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`Diagram showing the star pattern and connecting lines of ${name}`}
        >
          <defs>
            <radialGradient id={`cd-bg-${objectId}`} cx="50%" cy="48%" r="64%">
              <stop offset="0%" stopColor="#3c498b" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#12122b" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#12122b" stopOpacity="1" />
            </radialGradient>
            <radialGradient id={`cd-star-${objectId}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f7f2ee" stopOpacity="0.95" />
              <stop offset="42%" stopColor="#8ca4ca" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#8ca4ca" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width={width} height={height} fill={`url(#cd-bg-${objectId})`} />

          {/* Subtle chart grid */}
          <g stroke="rgba(140,164,202,0.12)" strokeWidth="1" strokeDasharray="3 6">
            <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} />
            <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} />
            <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} />
            <line x1={width * 0.25} y1="0" x2={width * 0.25} y2={height} />
            <line x1={width * 0.5} y1="0" x2={width * 0.5} y2={height} />
            <line x1={width * 0.75} y1="0" x2={width * 0.75} y2={height} />
          </g>

          {/* Connecting pattern lines */}
          <g stroke="#8ca4ca" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.86">
            {record.segs.map((polyline, idx) => (
              <polyline
                key={idx}
                points={polyline
                  .map(([ra, dec]) => {
                    const p = toSvg(ra, dec);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join("")}
              />
            ))}
          </g>

          {/* Pattern vertex stars */}
          {nodes.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r="7" fill={`url(#cd-star-${objectId})`} />
              <circle cx={pt.x} cy={pt.y} r="2.8" fill="#f7f2ee" />
            </g>
          ))}

          {/* Highlighted named bright stars + clean labels */}
          {namedStars.map((star) => {
            const radius = Math.max(3.6, Math.min(7.5, 6.8 - star.mag * 1.1));
            const warm = star.bv > 1.0;
            const alignRight = star.x > width * 0.78;
            const tx = alignRight ? star.x - 11 : star.x + 11;
            const anchor = alignRight ? "end" : "start";
            return (
              <g key={star.hip}>
                <circle cx={star.x} cy={star.y} r={radius * 2.7} fill={`url(#cd-star-${objectId})`} opacity="0.8" />
                <circle cx={star.x} cy={star.y} r={radius} fill={warm ? "#a9bede" : "#f7f2ee"} />
                <text
                  x={tx}
                  y={star.y + 4}
                  textAnchor={anchor}
                  fill="#f7f2ee"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="var(--font-dm-sans), ui-sans-serif, sans-serif"
                  style={{ paintOrder: "stroke", stroke: "#12122b", strokeWidth: 4 }}
                >
                  {star.name}
                </text>
              </g>
            );
          })}

          {/* Compass cue */}
          <text x="16" y="24" fill="#98a8c9" fontSize="11" fontFamily="var(--font-ibm-plex-mono), monospace">
            N ↑ · E ←
          </text>
        </svg>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs leading-5 text-muted">
        <span>{mapping.subtitle}. Larger dots highlight brighter stars; light-blue dots mark cooler giants.</span>
        <span className="inline-flex items-center gap-3 text-[11px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-starlight" aria-hidden="true" /> Hot / bright
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary-hover" aria-hidden="true" /> Giant / cool
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
