"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/class-names";
import { SiteFooter } from "./site-footer";
import { SiteHeader, type HeaderUser } from "./site-header";

/**
 * App chrome: header on every page, footer everywhere except the full-viewport sky explorer.
 * The header is fixed, so <main> carries the 4rem top offset.
 */
export function AppChrome({ children, user }: { children: React.ReactNode; user: HeaderUser }) {
  const pathname = usePathname();
  const isSky = pathname === "/sky";
  return (
    <>
      <SiteHeader user={user} />
      <main id="main" className={cn("flex-1 pt-16", isSky ? "" : "flex flex-col")}>
        {children}
      </main>
      {!isSky && <SiteFooter signedIn={Boolean(user)} />}
    </>
  );
}
