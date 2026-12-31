import Link from "next/link";
import { ArrowUpRight, BookOpen, ExternalLink, Eye, History, Info, Telescope } from "lucide-react";
import { CategoryChip, CategoryIcon } from "./category-chip";
import { ConstellationDiagram } from "./constellation-diagram";
import type { PublicCatalogObject } from "../public";
import type { CatalogObjectStatus } from "../status";

export type RelatedObject = { object: PublicCatalogObject; status: CatalogObjectStatus };

function Paragraphs({ text }: { text: string }) {
  const parts = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  return (
    <div className="space-y-3.5">
      {parts.map((part, index) => (
        <p key={index} className="max-w-[68ch] text-[15px] leading-7 text-ink-2">
          {part}
        </p>
      ))}
    </div>
  );
}

function Section({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string;
  icon: typeof Info;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="pt-6 first:pt-0">
      <h2
        id={`${id}-heading`}
        className="flex items-center gap-3 font-display text-2xl font-semibold text-ink sm:text-[28px]"
      >
        <Icon className="size-6 shrink-0 text-cyan sm:size-7" aria-hidden="true" />
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/**
 * Full science content for an AVAILABLE or UNLOCKED object. Never rendered for level-locked
 * objects — the locked view shows only the teaser and the level requirement.
 */
export function ObjectDetailContent({ object, related }: { object: PublicCatalogObject; related: RelatedObject[] }) {
  const magnitudeValue =
    object.magnitude != null
      ? `Apparent magnitude ${object.magnitude.toFixed(1)}`
      : (object.magnitudeNote ?? "Varies — see note");
  return (
    <div className="space-y-8">
      <Section id="overview" icon={BookOpen} title="Overview">
        <Paragraphs text={object.description} />
      </Section>

      {object.kind === "constellation" && <ConstellationDiagram objectId={object.id} name={object.name} />}

      <Section id="science" icon={Info} title="Science & key facts">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <div className="pb-3">
            <dt className="text-xs font-medium text-muted">Distance from Earth</dt>
            <dd className="mt-1 text-[15px] leading-6 text-ink">{object.distanceText}</dd>
          </div>
          <div className="pb-3">
            <dt className="text-xs font-medium text-muted">Brightness</dt>
            <dd className="mt-1 text-[15px] leading-6 tabular-nums text-ink">{magnitudeValue}</dd>
            {object.magnitudeNote && <dd className="mt-1 text-xs leading-5 text-muted">{object.magnitudeNote}</dd>}
          </div>
          <div className="pb-3">
            <dt className="text-xs font-medium text-muted">Constellation</dt>
            <dd className="mt-1 text-[15px] leading-6 text-ink">{object.constellation}</dd>
          </div>
          <div className="pb-3">
            <dt className="text-xs font-medium text-muted">Category</dt>
            <dd className="mt-1">
              <CategoryChip category={object.category} />
            </dd>
          </div>
        </dl>
      </Section>

      {object.history && (
        <Section id="history" icon={History} title="History & name">
          <Paragraphs text={object.history} />
        </Section>
      )}

      <Section id="observing" icon={Telescope} title="Observation guide">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold text-cyan">Best time of year</h3>
            <p className="mt-2 text-[15px] leading-7 text-ink-2">{object.bestViewing}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-cyan">Tips &amp; equipment</h3>
            <p className="mt-2 text-[15px] leading-7 text-ink-2">{object.observationTips}</p>
          </div>
        </div>
        <p className="mt-5 flex items-start gap-2 pl-3.5 text-xs leading-5 text-muted">
          <Eye className="mt-0.5 size-3.5 shrink-0 text-cyan" aria-hidden="true" />
          <span>
            Being above the horizon does not mean an object is visible to the naked eye. The Sky explorer shows
            calculated position and practical visibility separately, with reasons.
          </span>
        </p>
      </Section>

      {related.length > 0 && (
        <Section id="related" icon={ArrowUpRight} title="Related objects">
          <ul>
            {related.map(({ object: item, status }) => (
              <li key={item.id}>
                <Link
                  href={`/catalog/${item.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 py-3 transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CategoryIcon category={item.category} className="size-4" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{item.name}</span>
                      <span className="block truncate text-xs text-muted">{item.tagline}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-muted">
                    {status === "locked"
                      ? `Level ${item.requiredLevel}`
                      : status === "unlocked"
                        ? "Unlocked"
                        : "Available"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="sources" icon={ExternalLink} title="Sources & further reading">
        <ul className="grid gap-2">
          {object.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-2 text-sm leading-6 text-cyan underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
              >
                <ExternalLink className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
                <span>{source.label}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-5 text-muted">
          Facts and figures are drawn from the sources above. Where a value varies over time it is labelled as such
          rather than presented as a fixed number.
        </p>
      </Section>
    </div>
  );
}
