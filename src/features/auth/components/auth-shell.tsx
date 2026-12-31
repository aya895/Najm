import Link from "next/link";
import { CalendarDays, Compass, Orbit, Telescope } from "lucide-react";
import { Logo } from "@/components/layout/logo";

const HIGHLIGHTS = [
  {
    icon: Telescope,
    title: "25 cosmic highlights",
    text: "Planets, stars, nebulae, galaxies, clusters, and black holes — explained plainly.",
  },
  {
    icon: Compass,
    title: "Real sky positions",
    text: "See where objects sit above you tonight and whether you can spot them.",
  },
  { icon: Orbit, title: "Unlock as you learn", text: "Short, friendly quizzes open up new corners of the night sky." },
  {
    icon: CalendarDays,
    title: "Never miss a big night",
    text: "Track eclipses, meteor showers, and bright planetary meet-ups.",
  },
];

/**
 * Split-screen auth layout: calm starfield panel with an animated meteor shower on the left,
 * form on the right.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="star-field relative hidden overflow-hidden bg-abyss lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <svg className="size-full" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" fill="none">
            <defs>
              <linearGradient id="auth-meteor-tail" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f7f2ee" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#8ca4ca" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#538dca" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="auth-meteor-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#7ee787" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#7ee787" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g stroke="url(#auth-meteor-tail)" strokeLinecap="round">
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "7s", "--meteor-delay": "0s" } as React.CSSProperties}
              >
                <line x1="520" y1="80" x2="430" y2="143" strokeWidth="1.8" />
                <circle cx="430" cy="143" r="5" fill="url(#auth-meteor-glow)" />
              </g>
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "9s", "--meteor-delay": "1.4s" } as React.CSSProperties}
              >
                <line x1="560" y1="110" x2="492" y2="158" strokeWidth="1.4" />
                <circle cx="492" cy="158" r="4" fill="url(#auth-meteor-glow)" />
              </g>
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "8s", "--meteor-delay": "2.6s" } as React.CSSProperties}
              >
                <line x1="590" y1="260" x2="500" y2="323" strokeWidth="1.6" />
                <circle cx="500" cy="323" r="4.5" fill="url(#auth-meteor-glow)" />
              </g>
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "10s", "--meteor-delay": "3.8s" } as React.CSSProperties}
              >
                <line x1="505" y1="30" x2="437" y2="79" strokeWidth="1.2" />
                <circle cx="437" cy="79" r="3.5" fill="url(#auth-meteor-glow)" />
              </g>
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "7.5s", "--meteor-delay": "5s" } as React.CSSProperties}
              >
                <line x1="545" y1="360" x2="465" y2="415" strokeWidth="1.8" />
                <circle cx="465" cy="415" r="5" fill="url(#auth-meteor-glow)" />
              </g>
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "11s", "--meteor-delay": "6.2s" } as React.CSSProperties}
              >
                <line x1="575" y1="430" x2="507" y2="478" strokeWidth="1.2" />
                <circle cx="507" cy="478" r="3.5" fill="url(#auth-meteor-glow)" />
              </g>
              <g
                className="animate-auth-meteor"
                style={{ "--meteor-dur": "8.5s", "--meteor-delay": "4.4s" } as React.CSSProperties}
              >
                <line x1="560" y1="540" x2="470" y2="603" strokeWidth="1.4" />
                <circle cx="470" cy="603" r="4" fill="url(#auth-meteor-glow)" />
              </g>
            </g>
          </svg>
        </div>
        <Link
          href="/"
          className="relative inline-flex w-fit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
          aria-label="Najm — home"
        >
          <Logo />
        </Link>

        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink">
            Step outside with a little more <span className="text-cyan">wonder</span>.
          </h2>
          <ul className="mt-8 grid gap-5">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, text }) => (
              <li key={itemTitle} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-deep/80 text-cyan">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{itemTitle}</span>
                  <span className="block text-sm leading-6 text-ink-2">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div aria-hidden="true" />
      </aside>

      <section className="relative flex items-center justify-center px-4 py-12 sm:px-8 lg:py-16">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link
              href="/"
              className="inline-flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
              aria-label="Najm — home"
            >
              <Logo />
            </Link>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-ink-2 sm:text-[15px]">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-6 text-center text-sm text-muted">{footer}</div> : null}
        </div>
      </section>
    </div>
  );
}
