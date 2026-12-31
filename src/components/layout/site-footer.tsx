import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const exploreLinks = signedIn
    ? [
        { href: "/sky", label: "Sky explorer" },
        { href: "/events", label: "Celestial events" },
        { href: "/catalog", label: "Learn" },
      ]
    : [
        { href: "/", label: "Home" },
        { href: "/sky", label: "Sky explorer" },
      ];

  const accountLinks = signedIn
    ? [
        { href: "/observatory", label: "Observatory & progress" },
        { href: "/observatory/settings", label: "Edit Profile" },
      ]
    : [
        { href: "/register", label: "Create an account" },
        { href: "/login", label: "Sign in" },
      ];

  const groups = [
    { title: "Explore", links: exploreLinks },
    { title: signedIn ? "Your observatory" : "Account", links: accountLinks },
  ];

  return (
    <footer className="bg-abyss pb-24 pt-14 md:pb-14">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-md">
            <Logo />
            <p className="mt-4 text-sm leading-6 text-ink-2">
              Explore the real night sky above your hometown, learn the stories behind distant worlds, and keep tabs on
              the moments worth stepping outside for.
            </p>
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="font-sans text-sm font-semibold text-ink">{group.title}</h2>
              <ul className="mt-4 grid gap-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-ink-2 transition-colors hover:text-cyan">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 space-y-3 pt-6 text-xs leading-5 text-muted">
          <p>
            <span className="font-medium text-ink-2">Credits:</span> Star &amp; constellation data from D3-Celestial
            (Hipparcos &amp; IAU) · weather by Open-Meteo.com · place search by OpenStreetMap Nominatim · Cosmic
            Birthday via NASA&apos;s Astronomy Picture of the Day · catalog &amp; event reference photography from NASA
            and partner missions (credited on each detail page).
          </p>
          <p className="pt-2 text-muted/80">© {new Date().getFullYear()} Najm · Built for curious stargazers.</p>
        </div>
      </div>
    </footer>
  );
}
