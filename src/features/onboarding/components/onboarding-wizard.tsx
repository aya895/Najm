"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarHeart,
  Check,
  Loader2,
  MapPin,
  Orbit,
  Rocket,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { APOD_ARCHIVE_START } from "@/lib/apod";
import { cn } from "@/lib/class-names";
import { completeOnboardingAction } from "@/features/observatory/actions";
import { LocationStep } from "@/features/location/location-step";
import { useLocation } from "@/features/location/location-provider";

const STEPS = [
  { id: 1, title: "Welcome", icon: Rocket },
  { id: 2, title: "Location", icon: MapPin },
  { id: 3, title: "Cosmic Birthday", icon: CalendarHeart },
] as const;

type StepId = (typeof STEPS)[number]["id"];

function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Three-step onboarding: welcome → location (GPS or city search, with privacy note and denied
 * fallback) → optional Cosmic Birthday. Finish marks the profile onboarded and opens the
 * observatory; skipping the birth date is a first-class choice.
 */
export function OnboardingWizard({
  displayName,
  initialBirthDate,
}: {
  displayName: string | null;
  initialBirthDate: string | null;
}) {
  const router = useRouter();
  const { location, hydrated } = useLocation();
  const [step, setStep] = React.useState<StepId>(1);
  const [birthDate, setBirthDate] = React.useState(initialBirthDate ?? "");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const isFirstRender = React.useRef(true);

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const finish = React.useCallback(
    async (withBirthDate: boolean) => {
      setSaving(true);
      setError(null);
      try {
        const result = await completeOnboardingAction({ birthDate: withBirthDate && birthDate ? birthDate : null });
        if (!result.ok) {
          setError(result.message);
          setSaving(false);
          return;
        }
        router.push("/observatory");
        router.refresh();
      } catch {
        setError("Your setup could not be saved right now. Please try again.");
        setSaving(false);
      }
    },
    [birthDate, router],
  );

  const greetingName = displayName?.trim();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          href="/sky"
          className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
        >
          Skip for now — go to the sky
        </Link>
      </div>

      <ol className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Setup progress">
        {STEPS.map(({ id, title, icon: Icon }) => {
          const state = id < step ? "done" : id === step ? "current" : "upcoming";
          return (
            <li
              key={id}
              aria-current={state === "current" ? "step" : undefined}
              data-testid={`onboarding-step-${id}`}
              data-state={state}
            >
              <div
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors sm:px-4",
                  state === "current"
                    ? "bg-cyan/[0.08] text-ink"
                    : state === "done"
                      ? "bg-success/[0.06] text-ink-2"
                      : "bg-abyss/40 text-muted",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold",
                    state === "current"
                      ? "bg-cyan/15 text-cyan"
                      : state === "done"
                        ? "bg-success/15 text-success"
                        : "bg-white/[0.04] text-muted",
                  )}
                >
                  {state === "done" ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <Icon className="size-4" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium opacity-80">Step {id}</span>
                  <span className="block truncate text-sm font-medium">{title}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      <section className="surface-card mt-6 rounded-2xl p-5 sm:p-8" aria-labelledby="onboarding-heading">
        {step === 1 && (
          <div className="space-y-5" data-testid="onboarding-welcome">
            <h1
              id="onboarding-heading"
              tabIndex={-1}
              ref={headingRef}
              className="font-display text-3xl font-medium tracking-[-0.02em] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan sm:text-4xl"
            >
              {greetingName ? `Welcome, ${greetingName}.` : "Welcome to Najm."}
            </h1>
            <p className="max-w-2xl text-[15px] leading-7 text-ink-2">
              Your observatory keeps everything in one place: the objects you unlock, your XP and badges, favorite
              objects, saved celestial events and even the NASA picture published on the day you were born. Two quick
              questions set it up — both take seconds.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: MapPin,
                  title: "Your location",
                  text: "Positions, local times and event visibility are calculated for where you are.",
                },
                {
                  icon: CalendarHeart,
                  title: "Cosmic Birthday (optional)",
                  text: "See NASA's Astronomy Picture of the Day published on your birth date.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-xl bg-abyss p-4">
                  <Icon className="size-4 text-cyan" aria-hidden="true" />
                  <p className="mt-2.5 font-sans text-base font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-sm leading-6 text-ink-2">{text}</p>
                </li>
              ))}
            </ul>
            <div className="flex items-start gap-2.5 rounded-xl bg-starlight/[0.06] px-4 py-3 text-sm leading-6 text-ink-2">
              <Orbit className="mt-1 size-4 shrink-0 text-starlight" aria-hidden="true" />
              <span>
                You start at <span className="font-medium text-ink">Level 1</span> with 3 of 25 objects available — the
                Moon, Jupiter and Sirius. Each Level you gain makes 2 more objects available.
              </span>
            </div>
            <div className="flex justify-end pt-5">
              <Button onClick={() => setStep(2)} data-testid="onboarding-start">
                Get started <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1
                id="onboarding-heading"
                tabIndex={-1}
                ref={headingRef}
                className="font-display text-3xl font-medium tracking-[-0.02em] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan sm:text-4xl"
              >
                Where are you observing from?
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] leading-7 text-ink-2">
                We use this to calculate the sky above you and show every event in your local time. Using device
                location asks your browser for permission; if you decline, searching for a city works just as well.
              </p>
            </div>
            {hydrated ? (
              <LocationStep onContinue={() => setStep(3)} />
            ) : (
              <p className="py-6 text-sm text-muted" role="status">
                Loading your location…
              </p>
            )}
            <div>
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Back
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void finish(true);
            }}
          >
            <div>
              <h1
                id="onboarding-heading"
                tabIndex={-1}
                ref={headingRef}
                className="font-display text-3xl font-medium tracking-[-0.02em] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan sm:text-4xl"
              >
                Your Cosmic Birthday{" "}
                <span className="font-sans text-lg font-normal text-muted sm:text-xl">(optional)</span>
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] leading-7 text-ink-2">
                Add the day you were born and your observatory will show the NASA Astronomy Picture of the Day for that
                date. It is the picture <span className="font-medium text-ink">published on</span> your birth date — it
                may have been captured earlier. You can skip this and add it later in Settings.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="onboarding-birth-date">Birth date</Label>
              <input
                id="onboarding-birth-date"
                type="date"
                value={birthDate}
                onChange={(event) => setBirthDate(event.target.value)}
                max={todayISO()}
                min="1900-01-01"
                className="field-input max-w-xs"
                data-testid="onboarding-birth-date"
              />
              <p className="text-xs leading-5 text-muted">
                NASA&apos;s APOD archive begins on 16 June 1995. If your birth date is earlier, we&apos;ll show the
                earliest available picture ({APOD_ARCHIVE_START}) and explain why.
              </p>
            </div>

            <div className="rounded-2xl bg-abyss/50 p-4 text-sm leading-6 text-ink-2">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                <span>
                  Observing from <span className="font-medium text-ink">{location.label}</span> · {location.timezone}
                </span>
              </p>
            </div>

            {error && (
              <div
                role="alert"
                data-testid="onboarding-error"
                className="flex items-start gap-2.5 rounded-xl bg-danger/10 px-3.5 py-3 text-sm leading-6 text-danger"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button type="button" variant="ghost" size="sm" onClick={() => setStep(2)} disabled={saving}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Back
              </Button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void finish(false)}
                  disabled={saving}
                  data-testid="onboarding-skip-birthday"
                >
                  Skip — don&apos;t add it
                </Button>
                <Button type="submit" disabled={saving} data-testid="onboarding-finish">
                  {saving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Setting up…
                    </>
                  ) : (
                    <>
                      Finish setup <ArrowRight className="size-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
