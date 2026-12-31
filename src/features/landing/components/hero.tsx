"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/fx/reveal";
import { Button } from "@/components/ui/button";
import type { HeaderUser } from "@/components/layout/site-header";

const TWINKLE_STARS = [
  { cx: 446, cy: 144, r: 2.1, fill: "#f7f2ee", dur: "3.6s", delay: "0.2s" },
  { cx: 492, cy: 184, r: 1.5, fill: "#8ca4ca", dur: "4.4s", delay: "1.1s" },
  { cx: 72, cy: 272, r: 1.8, fill: "#f7f2ee", dur: "3.9s", delay: "0.6s" },
  { cx: 468, cy: 406, r: 2.3, fill: "#c4b366", dur: "4.8s", delay: "0s" },
  { cx: 118, cy: 434, r: 1.9, fill: "#f7f2ee", dur: "3.5s", delay: "1.8s" },
  { cx: 386, cy: 462, r: 1.6, fill: "#8ca4ca", dur: "5.1s", delay: "0.9s" },
  { cx: 152, cy: 84, r: 2.0, fill: "#c4b366", dur: "4.2s", delay: "1.4s" },
  { cx: 76, cy: 378, r: 2.2, fill: "#ddd08f", dur: "3.8s", delay: "2.1s" },
  { cx: 342, cy: 76, r: 1.5, fill: "#f7f2ee", dur: "4.7s", delay: "0.4s" },
  { cx: 214, cy: 486, r: 1.8, fill: "#f7f2ee", dur: "4.1s", delay: "1.6s" },
];

/**
 * Landing hero: editorial copy beside an animated navy/cyan/cream night-sky illustration
 * featuring a gently floating ringed planet, twinkling drifting stars, and occasional meteors.
 * Hovering scales the illustration smoothly; clicking bounces only the planet and its rings.
 */
export function LandingHero({ user }: { user: HeaderUser }) {
  const signedIn = Boolean(user);
  const [bounceCount, setBounceCount] = React.useState(0);

  return (
    <section className="relative overflow-hidden bg-abyss">
      <div aria-hidden="true" className="star-field animate-star-drift absolute inset-0 opacity-75" />

      <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 pb-16 pt-16 sm:px-6 sm:pt-24 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12 lg:px-8 lg:pb-24 lg:pt-28">
        <Reveal mode="mount" y={16} className="min-w-0">
          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-[3.5rem] lg:text-[4.25rem]">
            The night sky,
            <br />
            <span className="bg-gradient-to-r from-[#f7f2ee] via-[#8ca4ca] to-[#c4b366] bg-clip-text text-transparent">
              honestly explained.
            </span>
          </h1>
          <p className="mt-6 max-w-xl font-sans text-base leading-7 text-ink-2 sm:text-[17px] sm:leading-8">
            Step into a live 3D sky tailored to where you stand, discover the stories behind distant worlds, and never
            miss the next eclipse, meteor shower, or bright planetary gathering.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild variant="explore" size="lg" className="w-full sm:w-auto">
              <Link href="/sky">
                Explore the Universe <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            {signedIn ? (
              <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                <Link href="/catalog">Browse the catalog</Link>
              </Button>
            ) : (
              <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                <Link href="/register">Create a free account</Link>
              </Button>
            )}
          </div>
        </Reveal>

        {/* Animated SVG night-sky illustration anchored to the navy/cyan/cream palette */}
        <Reveal mode="mount" delay={0.1} y={20}>
          <button
            type="button"
            onClick={() => setBounceCount((value) => value + 1)}
            aria-label="Bounce the night-sky planet"
            title="Click to bounce"
            className="group relative mx-auto block aspect-square w-full max-w-[32rem] cursor-pointer rounded-full transition-transform duration-500 ease-out hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream lg:max-w-none"
            data-testid="hero-visual"
          >
            <div className="size-full">
              <svg viewBox="0 0 560 560" className="relative size-full" role="presentation" aria-hidden="true">
                <defs>
                  <radialGradient id="skyBackdrop" cx="50%" cy="46%" r="60%">
                    <stop offset="0%" stopColor="#538dca" stopOpacity="0.34" />
                    <stop offset="50%" stopColor="#232a58" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#12122b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="planetSphere" cx="32%" cy="28%" r="76%">
                    <stop offset="0%" stopColor="#f7f2ee" />
                    <stop offset="22%" stopColor="#f3d690" />
                    <stop offset="52%" stopColor="#e1a956" />
                    <stop offset="82%" stopColor="#b86b2c" />
                    <stop offset="100%" stopColor="#4b2a15" />
                  </radialGradient>
                  <radialGradient id="planetAura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#c4b366" stopOpacity="0.34" />
                    <stop offset="58%" stopColor="#c47b32" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#12122b" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="meteorTrailA" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f7f2ee" stopOpacity="1" />
                    <stop offset="40%" stopColor="#ddd08f" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#8ca4ca" stopOpacity="0" />
                  </linearGradient>
                  <clipPath id="planetMask">
                    <circle cx="280" cy="276" r="110" />
                  </clipPath>
                </defs>

                <rect width="560" height="560" fill="url(#skyBackdrop)" />

                {/* Subtle astrolabe circles */}
                <g stroke="rgba(196,179,102,0.18)" strokeWidth="1" fill="none">
                  <circle cx="280" cy="276" r="222" />
                  <circle cx="280" cy="276" r="184" strokeDasharray="2 7" />
                  <line x1="280" y1="36" x2="280" y2="516" stroke="rgba(140,164,202,0.1)" />
                  <line x1="40" y1="276" x2="520" y2="276" stroke="rgba(140,164,202,0.1)" />
                </g>

                {/* Drifting star layer */}
                <g className="animate-star-drift">
                  <g stroke="rgba(247,242,238,0.38)" strokeWidth="1.2" strokeDasharray="3 4" fill="none">
                    <polyline points="82,162 118,142 152,158 176,128" />
                  </g>
                  <g fill="#f7f2ee">
                    <circle cx="82" cy="162" r="2.8" />
                    <circle cx="118" cy="142" r="2.2" />
                    <circle cx="152" cy="158" r="2.4" />
                    <circle cx="176" cy="128" r="3" />
                  </g>

                  {TWINKLE_STARS.map((s, idx) => (
                    <circle
                      key={idx}
                      cx={s.cx}
                      cy={s.cy}
                      r={s.r}
                      fill={s.fill}
                      className="animate-star-twinkle"
                      style={{ "--twinkle-dur": s.dur, "--twinkle-delay": s.delay } as React.CSSProperties}
                    />
                  ))}
                </g>

                {/* Occasional meteors */}
                <g
                  className="animate-meteor"
                  style={{ "--meteor-dur": "9.5s", "--meteor-delay": "1.2s" } as React.CSSProperties}
                >
                  <line
                    x1="452"
                    y1="92"
                    x2="514"
                    y2="52"
                    stroke="url(#meteorTrailA)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <circle cx="452" cy="92" r="2.8" fill="#7ee787" />
                </g>
                <g
                  className="animate-meteor"
                  style={{ "--meteor-dur": "13s", "--meteor-delay": "5.8s" } as React.CSSProperties}
                >
                  <line
                    x1="218"
                    y1="68"
                    x2="270"
                    y2="34"
                    stroke="url(#meteorTrailA)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="218" cy="68" r="2.2" fill="#7ee787" />
                </g>

                {/* Floating planet + rings (the only layer that reacts to clicks) */}
                <g key={bounceCount} className={bounceCount > 0 ? "animate-planet-bounce" : undefined}>
                  <g className="animate-planet-float">
                    <circle cx="280" cy="276" r="168" fill="url(#planetAura)" />

                  {/* Back ring */}
                  <g className="animate-ring-breathe">
                    <ellipse
                      cx="280"
                      cy="276"
                      rx="222"
                      ry="70"
                      fill="none"
                      stroke="rgba(83,141,202,0.5)"
                      strokeWidth="12"
                      transform="rotate(-17 280 276)"
                    />
                    <ellipse
                      cx="280"
                      cy="276"
                      rx="186"
                      ry="56"
                      fill="none"
                      stroke="rgba(247,242,238,0.26)"
                      strokeWidth="2"
                      transform="rotate(-17 280 276)"
                    />
                  </g>

                    {/* Planet sphere */}
                    <circle cx="280" cy="276" r="110" fill="url(#planetSphere)" />
                    <g clipPath="url(#planetMask)" opacity="0.48">
                      <ellipse cx="280" cy="232" rx="134" ry="12" fill="rgba(247,242,238,0.24)" />
                      <ellipse cx="280" cy="278" rx="134" ry="10" fill="rgba(75,42,21,0.46)" />
                      <ellipse cx="280" cy="312" rx="134" ry="15" fill="rgba(196,179,102,0.28)" />
                      <ellipse cx="280" cy="346" rx="134" ry="9" fill="rgba(75,42,21,0.52)" />
                    </g>
                    <circle cx="280" cy="276" r="110" fill="none" stroke="rgba(247,242,238,0.28)" strokeWidth="1" />

                    {/* Front ring */}
                    <g className="animate-ring-breathe">
                      <path
                        d="M 68 341 A 222 70 -17 0 0 492 211"
                        fill="none"
                        stroke="rgba(196,179,102,0.9)"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 102 330 A 186 56 -17 0 0 458 222"
                        fill="none"
                        stroke="rgba(140,164,202,0.62)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>
                </g>
              </svg>
            </div>
          </button>
        </Reveal>
      </div>
    </section>
  );
}
