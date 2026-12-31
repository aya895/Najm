"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Compass, Home, LayoutGrid, Menu, Orbit, Settings, UserRound } from "lucide-react";
import { SoundToggle } from "@/components/fx/sound-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LocationPill } from "@/features/location/location-pill";
import { cn } from "@/lib/class-names";
import { Logo } from "./logo";

const SIGNED_IN_NAV_ITEMS = [
  { href: "/sky", label: "Sky", icon: Orbit },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/catalog", label: "Learn", icon: LayoutGrid },
] as const;

const GUEST_NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/sky", label: "Sky", icon: Orbit },
] as const;

export type HeaderUser = {
  email: string;
  displayName: string | null;
  avatarUrl?: string | null;
} | null;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ user }: { user: HeaderUser }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const isLanding = pathname === "/";
  const showLocationPill = pathname === "/sky" || pathname === "/events" || pathname.startsWith("/events/");

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const solid = !isLanding || scrolled;
  const initial = (user?.displayName?.trim()?.[0] ?? user?.email?.[0] ?? "?").toUpperCase();
  const desktopNavItems = user ? SIGNED_IN_NAV_ITEMS : [{ href: "/sky", label: "Sky", icon: Orbit }];

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 h-16  transition-colors duration-200",
          solid ? "bg-void/92 backdrop-blur-md" : "bg-void/35",
        )}
      >
        <div className="relative mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: logo + optional location pill */}
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="flex min-h-11 shrink-0 items-center rounded-xl pr-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
              aria-label="Najm — home"
            >
              <Logo />
            </Link>

            {showLocationPill && (
              <div className="hidden min-w-0 xl:block">
                <LocationPill
                  variant="plain"
                  dialogTab="search"
                  locked={!user && pathname === "/sky"}
                  label={!user && pathname === "/sky" ? "London (default location)" : undefined}
                  lockedHint="Sign in to explore the sky for your own location"
                />
              </div>
            )}
          </div>

          {/* Center: primary navigation tabs */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:absolute md:left-1/2 md:flex md:-translate-x-1/2"
          >
            {desktopNavItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-all duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-cyan",
                    active ? "bg-primary text-void" : "text-ink-2 hover:bg-white/[0.07] hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: sound toggle + account / CTA */}
          <div className="flex shrink-0 items-center gap-2">
            <SoundToggle className="hidden sm:inline-flex" />

            {user ? (
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="hidden h-10 rounded-full pl-1.5 pr-4 md:inline-flex"
              >
                <Link href="/observatory" aria-label={`Your observatory (${user.email})`}>
                  <span className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-void">
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.avatarUrl} alt="" className="size-full object-cover" />
                    ) : (
                      initial
                    )}
                  </span>
                  <span className="max-w-32 truncate">{user.displayName?.trim() || "My observatory"}</span>
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden h-10 md:inline-flex">
                  <Link href="/login">Sign in</Link>
                </Button>
                {pathname !== "/sky" && (
                  <Button asChild variant="explore" size="sm" className="hidden h-10 md:inline-flex">
                    <Link href="/sky">
                      <Compass className="size-4" aria-hidden="true" /> Explore the Universe
                    </Link>
                  </Button>
                )}
              </>
            )}

            {/* Mobile menu */}
            <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open menu"
                  data-testid="mobile-menu-button"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </DialogTrigger>
              <DialogContent className="top-4 max-w-[calc(100vw-1.5rem)] translate-y-0 gap-5 rounded-3xl p-5">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Logo />
                  </DialogTitle>
                  <DialogDescription className="sr-only">Site navigation and account links</DialogDescription>
                </DialogHeader>
                <nav aria-label="Mobile" className="grid gap-1.5">
                  {(user
                    ? [
                        ...SIGNED_IN_NAV_ITEMS,
                        { href: "/observatory", label: "Observatory", icon: UserRound },
                        { href: "/observatory/settings", label: "Edit Profile", icon: Settings },
                      ]
                    : GUEST_NAV_ITEMS
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-[15px] font-medium transition-colors",
                          active ? "bg-surface-2 text-ink" : "text-ink-2 hover:bg-white/[0.06] hover:text-ink",
                        )}
                      >
                        <Icon className="size-5 text-cyan" aria-hidden="true" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
                <div className="flex items-center justify-between pt-4">
                  <span className="text-sm text-ink-2">Sound effects</span>
                  <SoundToggle size="pill" showLabel />
                </div>
                <div className="grid gap-2 pt-4">
                  {user ? (
                    <>
                      <p className="px-1 text-xs text-muted">Signed in as {user.email}</p>
                      <Button asChild variant="primary" onClick={() => setMenuOpen(false)}>
                        <Link href="/observatory">My observatory</Link>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button asChild variant="explore" onClick={() => setMenuOpen(false)}>
                        <Link href="/register">Create free account</Link>
                      </Button>
                      <Button asChild variant="secondary" onClick={() => setMenuOpen(false)}>
                        <Link href="/login">Sign in</Link>
                      </Button>
                    </>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>
      <MobileNav pathname={pathname} signedIn={Boolean(user)} />
    </>
  );
}

/** Bottom tab bar for small screens (hidden on landing page and desktop). */
function MobileNav({ pathname, signedIn }: { pathname: string; signedIn: boolean }) {
  if (pathname === "/") return null;
  const items = signedIn
    ? [...SIGNED_IN_NAV_ITEMS, { href: "/observatory", label: "Profile", icon: UserRound }]
    : GUEST_NAV_ITEMS;

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-40 bg-void/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className={cn("mx-auto grid max-w-md", signedIn ? "grid-cols-4" : "grid-cols-2")}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-ink" : "text-muted hover:text-ink-2",
                )}
              >
                {active && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 bg-cyan" />}
                <Icon className={cn("size-5", active ? "text-cyan" : "")} aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
