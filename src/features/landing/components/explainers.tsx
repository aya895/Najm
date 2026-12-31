import Link from "next/link";
import { ArrowRight, CalendarDays, Eye, Orbit, Telescope, Trophy } from "lucide-react";
import { Reveal } from "@/components/fx/reveal";

const STEPS = [
  {
    number: "01",
    icon: Orbit,
    title: "Look up from where you stand",
    text: "Spin around a live 3D night sky built for your spot on Earth, at any date or hour. Stars, planets, the Moon, and constellations appear right where nature puts them.",
  },
  {
    number: "02",
    icon: Telescope,
    title: "Learn a little, unlock more",
    text: "Begin with the Moon, Jupiter, and Sirius. Read their quick guides, pass a fun five-question quiz (4/5 or higher), earn +100 XP, and unlock two brand-new objects every level.",
  },
  {
    number: "03",
    icon: CalendarDays,
    title: "Catch nights worth staying up for",
    text: "Browse eclipses, meteor showers, and planetary meet-ups in your local time, see whether you can actually spot them, and save favorites to your night planner.",
  },
];

const IDEAL_VS_REAL = [
  {
    icon: Orbit,
    title: "The idealized clear-sky view",
    tone: "ideal",
    points: [
      "Always crisp and cloud-free so you can learn true star patterns without city glare getting in the way.",
      "Plots 5,044 real stars, 88 constellations, and the Solar System for the exact minute you choose.",
      "Drag to explore, zoom in close, and tap any object to see what it is.",
      "Clearly labeled via the info icon: calculated positions, not a photograph.",
    ],
  },
  {
    icon: Eye,
    title: "Real-world sky visibility",
    tone: "real",
    points: [
      "Explained separately for every object and event — never by hiding things in the sky map.",
      "Takes height above the horizon, twilight, moonlight, and your local sky brightness into account.",
      "Gives honest, plain-language reasons so you know what to expect before stepping out.",
      "Optional weather snapshots help you plan — while never disguising the underlying astronomy.",
    ],
  },
];

export function HowItWorks({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section aria-labelledby="how-heading" className="pt-14 lg:pt-18">
      <Reveal className="max-w-2xl">
        <h2
          id="how-heading"
          className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.35rem] sm:leading-[1.14]"
        >
          From a first glance to a <span className="text-cyan">sky you know</span>
        </h2>
        <p className="mt-3 text-base leading-7 text-ink-2">
          Start wandering the sky as a guest right away. Create a free account whenever you&apos;re ready to unlock the
          full catalog, save favorites, and track your discoveries.
        </p>
      </Reveal>

      <ol className="mt-10 grid list-none gap-6 lg:grid-cols-3 lg:gap-8">
        {STEPS.map(({ number, icon: Icon, title, text }, idx) => (
          <Reveal
            key={number}
            as="li"
            delay={idx * 0.08}
            className="surface-card surface-card-interactive cream-edge flex flex-col rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-14 items-center justify-center text-cyan">
                <Icon className="size-7" aria-hidden="true" />
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-cyan">{number}</span>
            </div>
            <h3 className="mt-5 font-sans text-lg font-semibold leading-6 text-ink">{title}</h3>
            <p className="mt-2.5 text-sm leading-7 text-ink-2">{text}</p>
          </Reveal>
        ))}
      </ol>

      <Reveal
        delay={0.14}
        className="surface-card surface-card-interactive cream-edge mt-8 flex flex-col items-start gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center text-starlight">
            <Trophy className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-sans text-base font-semibold text-ink">Level 1 → 13, one rewarding step at a time</p>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
              Every first quiz pass earns +100 XP, and every 200 XP raises your level — opening two more celestial
              objects to explore. Retakes stay open anytime for fun practice.
            </p>
          </div>
        </div>
        <Link
          href="/catalog"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-abyss px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-cyan"
        >
          {signedIn ? "Open catalog" : "Browse the catalog"} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}

export function IdealVsReal() {
  return (
    <section aria-labelledby="honest-heading" className="pt-14 lg:pt-18">
      <Reveal className="max-w-2xl">
        <h2
          id="honest-heading"
          className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.35rem] sm:leading-[1.14]"
        >
          Idealized view <span className="text-cyan">with real visibility</span>
        </h2>
        <p className="mt-3 text-base leading-7 text-ink-2">
          We never blur what&apos;s mathematically overhead with what&apos;s easy to spot from a city balcony. You
          always get both answers, side by side.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-6 lg:grid-cols-2 lg:gap-8">
        {IDEAL_VS_REAL.map(({ icon: Icon, title, tone, points }, idx) => (
          <Reveal
            key={title}
            as="article"
            delay={idx * 0.08}
            className="surface-card surface-card-interactive cream-edge rounded-2xl p-6"
          >
            <div className="flex items-center gap-3.5">
              <span
                className={
                  tone === "ideal"
                    ? "flex size-12 shrink-0 items-center justify-center text-cyan"
                    : "flex size-12 shrink-0 items-center justify-center text-starlight"
                }
              >
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="font-sans text-lg font-semibold text-ink">{title}</h3>
            </div>
            <ol className="mt-5 grid list-none gap-3">
              {points.map((point, index) => (
                <li key={point} className="flex items-start gap-2.5 text-sm leading-6 text-ink-2">
                  <span
                    className={
                      tone === "ideal"
                        ? "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-cyan/15 font-mono text-[11px] font-semibold tabular-nums text-cyan"
                        : "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-cyan/15 font-mono text-[11px] font-semibold tabular-nums text-cyan"
                    }
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
