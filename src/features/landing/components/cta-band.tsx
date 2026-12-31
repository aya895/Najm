import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/fx/reveal";
import { Button } from "@/components/ui/button";

export function LandingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-abyss">
      <Reveal className="relative mx-auto flex max-w-[960px] flex-col items-center px-4 py-16 text-center sm:px-6 lg:py-24">
        <h2
          id="cta-heading"
          className="max-w-2xl font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.75rem]"
        >
          Look up with a little more <span className="text-cyan">understanding</span>.
        </h2>
        <p className="mt-4 max-w-xl text-base leading-7 text-ink-2">
          Open tonight&apos;s interactive sky, meet the planets and brightest stars, and turn every clear evening into a
          discovery.
        </p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Button asChild variant="explore" size="lg">
            <Link href="/sky">
              Explore the Universe <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          {signedIn ? (
            <Button asChild variant="secondary" size="lg">
              <Link href="/observatory">Open your observatory</Link>
            </Button>
          ) : (
            <Button asChild variant="secondary" size="lg">
              <Link href="/register">Create a free account</Link>
            </Button>
          )}
        </div>
      </Reveal>
    </section>
  );
}
