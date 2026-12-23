// The legal pages' checks, as pure functions: what is still open, what blocks launch, "last updated".
// Type imports only, so `node --test` loads this file directly.
import type { LegalConfig } from "@/config/legal";
import type { Processor } from "@/config/processors";
import type { StorageEntry } from "@/config/storage";
import type { UsageEvent } from "@/config/events";

export type LegalPage = "privacy" | "terms";
export type Change = { date: string; page: LegalPage; summary: string };
export type OpenValue = { key: string; name: string; file: string };

/** Every null in LEGAL (arrays skipped), by dotted key, named from LEGAL_NAMES. An unnamed one is a bug. */
export function openLegal(legal: LegalConfig, names: Record<string, string>): OpenValue[] {
  const walk = (value: unknown, key: string): OpenValue[] => {
    if (value === null) {
      if (!names[key]) throw new Error(`src/config/legal.ts: "${key}" is open but has no name in LEGAL_NAMES`);
      return [{ key, name: names[key], file: "src/config/legal.ts" }];
    }
    if (typeof value !== "object" || Array.isArray(value)) return [];
    return Object.entries(value).flatMap(([child, inner]) => walk(inner, key ? `${key}.${child}` : child));
  };
  return walk(legal, "");
}

/** A processor still being chosen, and every processor's storage region not yet known. */
export function openProcessors(processors: Processor[]): OpenValue[] {
  const file = "src/config/processors.ts";
  return processors.flatMap((processor) => {
    const who = processor.name ?? processor.label ?? processor.role;
    return [
      ...(!processor.chosen || !processor.name ? [{ key: `processor:${processor.role}`, name: `${who}: which company`, file }] : []),
      ...(processor.region === null ? [{ key: `region:${processor.role}`, name: `${who}: where data is stored`, file }] : []),
    ];
  });
}

/** The cookie-banner guard: tracking storage without the banner can't build. */
export function cookieProblem(storage: StorageEntry[], cookieBanner: LegalConfig["cookieBanner"]): string | null {
  const tracking = storage.filter(({ purpose }) => purpose === "analytics" || purpose === "marketing");
  if (tracking.length === 0 || cookieBanner.required) return null;
  return `${tracking.map(({ key }) => key).join(", ")} ${tracking.length === 1 ? "is" : "are"} for analytics or marketing, so LEGAL.cookieBanner.required must be true and the #cookies text must change`;
}

/** Field names that would mean collecting personal data or free text. */
const PERSONAL = /email|e-mail|name|text|message|comment|address|phone/i;
export const personalFields = (events: UsageEvent[]) =>
  events.flatMap(({ name, fields }) => fields.filter((field) => PERSONAL.test(field)).map((field) => `${name}: ${field}`));

/** The newest change for a page: its "Last updated". */
export function lastUpdated(changes: Change[], page: LegalPage): string {
  const dates = changes.filter((change) => change.page === page).map(({ date }) => date).toSorted();
  if (dates.length === 0) throw new Error(`content/legal/changes.ts: no entry for /${page}`);
  return dates.at(-1)!;
}

/** Newest first, for the Changes section. */
export const changesFor = (changes: Change[], page: LegalPage) =>
  changes.filter((change) => change.page === page).toSorted((a, b) => b.date.localeCompare(a.date));

export type ReviewStatus = "ok" | "unreviewed" | "unrecorded" | "changed";

/**
 * Has the text changed since the lawyer signed it off? The hash recorded with the review date must match.
 * unrecorded: a review date without a recorded hash (record it). changed: text edited under the same review date.
 */
export function reviewStatus(
  reviewedOn: string | null,
  recorded: { reviewedOn: string; hash: string } | undefined,
  hash: string,
): ReviewStatus {
  if (!reviewedOn) return "unreviewed";
  if (!recorded || recorded.reviewedOn !== reviewedOn) return "unrecorded";
  return recorded.hash === hash ? "ok" : "changed";
}

const REVIEW_TEXT: Record<Exclude<ReviewStatus, "ok">, string> = {
  unreviewed: "no lawyer review is recorded (LEGAL.review in src/config/legal.ts)",
  unrecorded: "the reviewed text isn't recorded; run LEGAL_RECORD=1 npm run build after the review",
  changed: "the text changed after the review; have it reviewed again, set a new LEGAL.review.reviewedOn, then record it",
};

/** Everything that blocks a launch build. Empty means the pages may ship. */
export function launchProblems(open: OpenValue[], reviews: Record<LegalPage, ReviewStatus>, storage: StorageEntry[] = []): string[] {
  return [
    ...open.map(({ name, file }) => `${name} is not decided (${file})`),
    ...storage.filter(({ isDevOnly }) => isDevOnly).map(({ key }) => `${key} is a development stand-in; remove it from the code and src/config/storage.ts`),
    ...(Object.entries(reviews) as [LegalPage, ReviewStatus][]).flatMap(([page, status]) =>
      status === "ok" ? [] : [`/${page}: ${REVIEW_TEXT[status]}`],
    ),
  ];
}
