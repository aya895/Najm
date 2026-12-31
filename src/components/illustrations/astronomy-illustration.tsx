import * as React from "react";
import type { ObjectCategory } from "@/features/catalog/types";
import type { EventCategory } from "@/lib/events/types";
import { cn } from "@/lib/class-names";

function StarBackdrop({ idPrefix, warm = false }: { idPrefix: string; warm?: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${idPrefix}-bg`} cx="50%" cy="46%" r="72%">
          <stop offset="0%" stopColor="#3c498b" stopOpacity="0.9" />
          <stop offset="52%" stopColor="#12122b" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#12122b" stopOpacity="1" />
        </radialGradient>
        <radialGradient id={`${idPrefix}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={warm ? "#c4b366" : "#a9bede"} stopOpacity="0.55" />
          <stop offset="60%" stopColor="#3c498b" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#12122b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${idPrefix}-bg)`} />
      <g fill="#f7f2ee" opacity="0.72">
        <circle cx="34" cy="36" r="1.4" />
        <circle cx="88" cy="24" r="1" opacity="0.55" />
        <circle cx="142" cy="48" r="1.3" opacity="0.65" />
        <circle cx="290" cy="30" r="1.6" opacity="0.8" />
        <circle cx="352" cy="46" r="1.2" opacity="0.5" />
        <circle cx="52" cy="212" r="1.2" opacity="0.6" />
        <circle cx="320" cy="222" r="1.5" opacity="0.65" />
        <circle cx="372" cy="184" r="1.1" opacity="0.45" />
        <circle cx="122" cy="228" r="1" opacity="0.4" />
      </g>
      <g fill="#8ca4ca" opacity="0.65">
        <circle cx="66" cy="96" r="1.7" />
        <circle cx="338" cy="108" r="1.8" />
        <circle cx="242" cy="216" r="1.4" />
      </g>
      <g fill="#c4b366" opacity="0.72">
        <circle cx="110" cy="52" r="1.6" />
        <circle cx="306" cy="158" r="1.9" />
        <circle cx="186" cy="88" r="1.3" />
        <circle cx="356" cy="200" r="1.4" />
      </g>
    </>
  );
}

/**
 * Bespoke astronomy-themed SVG illustrations anchored to the deep-space plum palette.
 * Used on landing cards so actual photographs are reserved for dedicated detail pages.
 */
export function EventIllustration({ category, className }: { category: EventCategory; className?: string }) {
  const id = `ev-${category}`;
  return (
    <svg
      viewBox="0 0 400 260"
      role="img"
      aria-hidden="true"
      className={cn("size-full object-cover", className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <StarBackdrop idPrefix={id} warm={category === "solar-eclipse" || category === "lunar-eclipse"} />

      {category === "meteor-shower" && (
        <g>
          <circle cx="290" cy="74" r="68" fill={`url(#${id}-glow)`} opacity="0.65" />
          {[
            { x1: 350, y1: 34, x2: 196, y2: 132, w: 3.2, o: 0.95 },
            { x1: 312, y1: 72, x2: 118, y2: 196, w: 2.4, o: 0.85 },
            { x1: 378, y1: 92, x2: 248, y2: 174, w: 1.9, o: 0.72 },
            { x1: 248, y1: 26, x2: 112, y2: 114, w: 1.6, o: 0.6 },
            { x1: 210, y1: 126, x2: 92, y2: 204, w: 1.4, o: 0.5 },
          ].map((m, i) => (
            <g key={i} opacity={m.o}>
              <line
                x1={m.x1}
                y1={m.y1}
                x2={m.x2}
                y2={m.y2}
                stroke={i % 2 === 0 ? "#c4b366" : "#f7f2ee"}
                strokeWidth={m.w}
                strokeLinecap="round"
              />
              <circle cx={m.x2} cy={m.y2} r={m.w + 0.8} fill="#7ee787" />
            </g>
          ))}
          <path d="M0 228 Q120 198 220 218 T400 206 L400 260 L0 260 Z" fill="#12122b" opacity="0.92" />
        </g>
      )}

      {category === "lunar-eclipse" && (
        <g>
          <circle cx="200" cy="130" r="102" fill={`url(#${id}-glow)`} />
          <circle
            cx="200"
            cy="130"
            r="56"
            fill="#6b4a2a"
            opacity="0.28"
            stroke="#8ca4ca"
            strokeOpacity="0.25"
            strokeDasharray="3 5"
          />
          <defs>
            <radialGradient id={`${id}-moon`} cx="35%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#f7f2ee" />
              <stop offset="42%" stopColor="#ddd08f" />
              <stop offset="72%" stopColor="#c4b366" />
              <stop offset="100%" stopColor="#6b4a2a" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="130" r="48" fill={`url(#${id}-moon)`} />
          <circle cx="182" cy="116" r="7" fill="#7a5a34" opacity="0.24" />
          <circle cx="216" cy="144" r="9" fill="#3d2a18" opacity="0.3" />
          <circle cx="208" cy="112" r="4" fill="#7a5a34" opacity="0.2" />
          <path d="M168 164 A48 48 0 0 0 242 108" fill="none" stroke="#a9bede" strokeWidth="1.8" strokeOpacity="0.6" />
        </g>
      )}

      {category === "solar-eclipse" && (
        <g>
          <circle cx="200" cy="130" r="110" fill={`url(#${id}-glow)`} />
          <circle cx="200" cy="130" r="68" fill="none" stroke="#a9bede" strokeWidth="1.5" strokeOpacity="0.28" />
          <circle cx="200" cy="130" r="52" fill="#c4b366" opacity="0.92" />
          <circle cx="200" cy="130" r="47" fill="#12122b" />
          <circle cx="235" cy="98" r="5.5" fill="#f7f2ee" />
          <circle cx="235" cy="98" r="12" fill="#a9bede" opacity="0.45" />
          <ellipse
            cx="200"
            cy="130"
            rx="108"
            ry="22"
            fill="none"
            stroke="#8ca4ca"
            strokeOpacity="0.22"
            transform="rotate(-14 200 130)"
          />
        </g>
      )}

      {category === "conjunction" && (
        <g>
          <ellipse
            cx="200"
            cy="132"
            rx="148"
            ry="44"
            fill="none"
            stroke="#8ca4ca"
            strokeOpacity="0.25"
            strokeDasharray="3 6"
            transform="rotate(-8 200 132)"
          />
          <circle cx="164" cy="126" r="58" fill={`url(#${id}-glow)`} opacity="0.55" />
          <circle cx="242" cy="120" r="48" fill={`url(#${id}-glow)`} opacity="0.45" />
          <circle cx="164" cy="126" r="28" fill="#c58a45" stroke="#f7f2ee" strokeOpacity="0.35" strokeWidth="1.2" />
          <ellipse
            cx="164"
            cy="126"
            rx="44"
            ry="12"
            fill="none"
            stroke="#a9bede"
            strokeOpacity="0.72"
            strokeWidth="2.4"
            transform="rotate(-18 164 126)"
          />
          <circle cx="242" cy="120" r="18" fill="#c4b366" opacity="0.92" />
          <circle cx="237" cy="115" r="5" fill="#f7f2ee" opacity="0.65" />
          <path d="M196 123 L218 122" stroke="#f7f2ee" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.65" />
        </g>
      )}

      {category === "opposition" && (
        <g>
          <circle cx="200" cy="130" r="96" fill="none" stroke="#538dca" strokeOpacity="0.26" strokeDasharray="3 5" />
          <circle cx="200" cy="130" r="64" fill="none" stroke="#8ca4ca" strokeOpacity="0.3" />
          <line x1="60" y1="130" x2="340" y2="130" stroke="#8ca4ca" strokeOpacity="0.36" strokeDasharray="4 4" />
          <circle cx="104" cy="130" r="22" fill="#c4b366" opacity="0.9" />
          <circle cx="200" cy="130" r="12" fill="#8ca4ca" />
          <circle cx="296" cy="130" r="24" fill="#c58a45" stroke="#f7f2ee" strokeOpacity="0.35" strokeWidth="1.2" />
          <ellipse
            cx="296"
            cy="130"
            rx="34"
            ry="8"
            fill="none"
            stroke="#8ca4ca"
            strokeWidth="1.6"
            strokeOpacity="0.75"
          />
        </g>
      )}

      {category === "other" && (
        <g>
          <circle cx="200" cy="130" r="90" fill={`url(#${id}-glow)`} opacity="0.6" />
          <circle cx="200" cy="130" r="62" fill="none" stroke="#8ca4ca" strokeWidth="1.4" strokeOpacity="0.45" />
          <ellipse
            cx="200"
            cy="130"
            rx="92"
            ry="30"
            fill="none"
            stroke="#a9bede"
            strokeWidth="1.6"
            strokeOpacity="0.6"
            transform="rotate(-22 200 130)"
          />
          <circle cx="200" cy="130" r="28" fill="#c58a45" stroke="#f7f2ee" strokeOpacity="0.4" />
          <path d="M200 102 A28 28 0 0 1 200 158 Z" fill="#a8652a" opacity="0.85" />
          <circle cx="116" cy="160" r="6" fill="#a9bede" />
          <circle cx="284" cy="100" r="5" fill="#f7f2ee" />
        </g>
      )}
    </svg>
  );
}

export function CatalogIllustration({
  objectId,
  category,
  locked = false,
  className,
}: {
  objectId: string;
  category: ObjectCategory;
  locked?: boolean;
  className?: string;
}) {
  const id = `cat-${objectId}`;
  return (
    <svg
      viewBox="0 0 400 260"
      role="img"
      aria-hidden="true"
      className={cn("size-full object-cover", locked && "grayscale opacity-55", className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <StarBackdrop idPrefix={id} warm={objectId === "sun" || objectId === "jupiter" || objectId === "saturn"} />

      {/* Saturn */}
      {objectId === "saturn" && (
        <g>
          <circle cx="200" cy="132" r="96" fill={`url(#${id}-glow)`} opacity="0.5" />
          <ellipse
            cx="200"
            cy="132"
            rx="126"
            ry="34"
            fill="none"
            stroke="#c4b366"
            strokeWidth="14"
            strokeOpacity="0.6"
            transform="rotate(-18 200 132)"
          />
          <ellipse
            cx="200"
            cy="132"
            rx="102"
            ry="26"
            fill="none"
            stroke="#a9bede"
            strokeWidth="3.5"
            strokeOpacity="0.65"
            transform="rotate(-18 200 132)"
          />
          <circle cx="200" cy="132" r="52" fill="#d0954f" />
          <path d="M150 120 Q200 112 250 120" stroke="#e9bd7e" strokeWidth="7" strokeOpacity="0.4" fill="none" />
          <path d="M148 138 Q200 132 252 138" stroke="#a8652a" strokeWidth="8" strokeOpacity="0.42" fill="none" />
          <path
            d="M84 170 A126 34 -18 0 0 316 94"
            fill="none"
            stroke="#f7f2ee"
            strokeWidth="6"
            strokeOpacity="0.78"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Jupiter */}
      {objectId === "jupiter" && (
        <g>
          <defs>
            <clipPath id={`${id}-jup`}>
              <circle cx="200" cy="130" r="64" />
            </clipPath>
            <radialGradient id={`${id}-jup-fill`} cx="35%" cy="32%" r="74%">
              <stop offset="0%" stopColor="#f7f2ee" />
              <stop offset="38%" stopColor="#f0c677" />
              <stop offset="68%" stopColor="#d8914a" />
              <stop offset="100%" stopColor="#6f431f" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="130" r="106" fill={`url(#${id}-glow)`} opacity="0.55" />
          <circle cx="200" cy="130" r="64" fill={`url(#${id}-jup-fill)`} />
          <g clipPath={`url(#${id}-jup)`}>
            <rect x="130" y="92" width="140" height="12" fill="#f7f2ee" opacity="0.28" />
            <rect x="130" y="114" width="140" height="15" fill="#c77a32" opacity="0.45" />
            <rect x="130" y="138" width="140" height="11" fill="#ddd08f" opacity="0.42" />
            <rect x="130" y="158" width="140" height="14" fill="#c4b366" opacity="0.46" />
            <ellipse cx="218" cy="144" rx="16" ry="9" fill="#c4b366" opacity="0.78" />
          </g>
          <circle cx="104" cy="132" r="4" fill="#f7f2ee" opacity="0.85" />
          <circle cx="292" cy="126" r="3" fill="#8ca4ca" />
        </g>
      )}

      {/* Moon */}
      {objectId === "moon" && (
        <g>
          <defs>
            <radialGradient id={`${id}-moon`} cx="34%" cy="30%" r="74%">
              <stop offset="0%" stopColor="#f7f2ee" />
              <stop offset="48%" stopColor="#ddd08f" />
              <stop offset="76%" stopColor="#c8a56a" />
              <stop offset="100%" stopColor="#6b4a2a" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="130" r="104" fill={`url(#${id}-glow)`} opacity="0.65" />
          <circle cx="200" cy="130" r="60" fill={`url(#${id}-moon)`} />
          <circle cx="180" cy="112" r="11" fill="#7a5a34" opacity="0.25" />
          <circle cx="218" cy="142" r="14" fill="#7a5a34" opacity="0.28" />
          <circle cx="214" cy="106" r="6" fill="#7a5a34" opacity="0.22" />
          <circle cx="174" cy="148" r="8" fill="#7a5a34" opacity="0.2" />
        </g>
      )}

      {/* Sirius / stars */}
      {(objectId === "sirius" || category === "stars") &&
        objectId !== "moon" &&
        objectId !== "jupiter" &&
        objectId !== "saturn" && (
          <g>
            <circle cx="200" cy="130" r="98" fill={`url(#${id}-glow)`} opacity="0.8" />
            <g stroke="#f7f2ee" strokeLinecap="round">
              <line x1="200" y1="54" x2="200" y2="206" strokeWidth="2.2" strokeOpacity="0.65" />
              <line x1="124" y1="130" x2="276" y2="130" strokeWidth="2.2" strokeOpacity="0.65" />
              <line x1="158" y1="88" x2="242" y2="172" strokeWidth="1.2" strokeOpacity="0.38" />
              <line x1="242" y1="88" x2="158" y2="172" strokeWidth="1.2" strokeOpacity="0.38" />
            </g>
            <circle cx="200" cy="130" r="22" fill="#ddd08f" />
            <circle cx="200" cy="130" r="10" fill="#f7f2ee" />
            <circle cx="256" cy="158" r="4.5" fill="#8ca4ca" opacity="0.85" />
          </g>
        )}

      {/* Generic fallbacks for remaining categories */}
      {!["saturn", "jupiter", "moon", "sirius"].includes(objectId) && category !== "stars" && (
        <g>
          <circle cx="200" cy="130" r="90" fill={`url(#${id}-glow)`} opacity="0.65" />
          {category === "constellations" && (
            <g stroke="#8ca4ca" strokeWidth="1.8" fill="none">
              <polyline points="116,96 164,124 218,108 268,144 238,186 172,172 164,124" strokeOpacity="0.72" />
              {[
                [116, 96],
                [164, 124],
                [218, 108],
                [268, 144],
                [238, 186],
                [172, 172],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 5.5 : 4} fill="#f7f2ee" />
              ))}
            </g>
          )}
          {category === "galaxies" && (
            <g transform="rotate(-16 200 130)">
              <ellipse cx="200" cy="130" rx="112" ry="36" fill="#3c498b" opacity="0.36" />
              <ellipse cx="200" cy="130" rx="76" ry="22" fill="#538dca" opacity="0.52" />
              <ellipse cx="200" cy="130" rx="28" ry="12" fill="#ddd08f" opacity="0.9" />
            </g>
          )}
          {category === "nebulae" && (
            <g>
              <circle cx="176" cy="122" r="56" fill="#3c498b" opacity="0.45" />
              <circle cx="228" cy="138" r="50" fill="#538dca" opacity="0.42" />
              <circle cx="200" cy="130" r="24" fill="#c4b366" opacity="0.46" />
              <circle cx="196" cy="126" r="3" fill="#f7f2ee" />
              <circle cx="212" cy="136" r="2.5" fill="#f7f2ee" />
            </g>
          )}
          {category === "planets" && (
            <circle cx="200" cy="130" r="52" fill="#c58a45" stroke="#c4b366" strokeOpacity="0.65" strokeWidth="2" />
          )}
          {category === "star-clusters" && (
            <g fill="#f7f2ee">
              {Array.from({ length: 14 }).map((_, i) => {
                const a = i * 2.4;
                const r = 10 + (i % 5) * 14;
                return (
                  <circle
                    key={i}
                    cx={200 + Math.cos(a) * r}
                    cy={130 + Math.sin(a) * r * 0.72}
                    r={i < 4 ? 4 : 2.3}
                    opacity={0.9 - i * 0.04}
                  />
                );
              })}
            </g>
          )}
          {category === "black-holes" && (
            <g>
              <ellipse
                cx="200"
                cy="130"
                rx="84"
                ry="20"
                fill="none"
                stroke="#c4b366"
                strokeWidth="8"
                opacity="0.78"
                transform="rotate(-10 200 130)"
              />
              <circle cx="200" cy="130" r="34" fill="#12122b" stroke="#8ca4ca" strokeWidth="2.4" />
            </g>
          )}
          {category === "other" && <circle cx="200" cy="130" r="54" fill="#c4b366" opacity="0.9" />}
        </g>
      )}
    </svg>
  );
}
