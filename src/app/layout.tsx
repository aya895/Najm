import type { Metadata, Viewport } from "next";
import { DM_Sans, IBM_Plex_Mono, Nunito } from "next/font/google";
import "./globals.css";
import { AppChrome } from "@/components/layout/app-chrome";
import { AppProviders } from "@/components/providers";
import type { AppLocation } from "@/features/location/types";
import { coordinateLabel } from "@/lib/geocoding";
import { getBackend } from "@/lib/backend/server";

const display = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const sans = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "Najm",
    template: "%s · Najm",
  },
  description:
    "Explore a calculated 3D night sky for your location, learn 25 curated celestial objects, and plan for eclipses, meteor showers and planetary events.",
  applicationName: "Najm",
};

export const viewport: Viewport = {
  themeColor: "#12122b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const backend = await getBackend();
  const user = await backend.auth.getUser();
  const profile = user ? await backend.getProfile().catch(() => null) : null;

  let profileLocation: AppLocation | null = null;
  if (profile && profile.latitude != null && profile.longitude != null && profile.timezone) {
    profileLocation = {
      label: profile.locationLabel?.trim() || coordinateLabel(profile.latitude, profile.longitude),
      latitude: profile.latitude,
      longitude: profile.longitude,
      timezone: profile.timezone,
      bortleEstimate: profile.bortleEstimate,
      bortleSource: profile.bortleSource,
      source: "profile",
    };
  }

  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-void font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only z-[100] rounded-lg bg-cyan px-4 py-2 font-medium text-void focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        <AppProviders initialProfileLocation={profileLocation} signedIn={Boolean(user)}>
          <div className="flex min-h-dvh flex-col">
            <AppChrome
              user={
                user
                  ? {
                      email: user.email,
                      displayName: profile?.displayName ?? null,
                      avatarUrl: profile?.avatarUrl ?? null,
                    }
                  : null
              }
            >
              {children}
            </AppChrome>
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
