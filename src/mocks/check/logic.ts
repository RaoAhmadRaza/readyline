// Pure rules for the 10-question check's mock backend. No value imports through "@/", so node:test can load it.
import type { QuestionOption } from "@/components/question/types";

export type Version = "A" | "B";

export const CHECK_LENGTH = 10;

/** A first check uses A, a retake uses B, and after both a retake repeats A and says so. */
export function pickVersion(finished: Version[]): { version: Version; repeatOfVersion?: "A" } {
  if (!finished.includes("A")) return { version: "A" };
  if (!finished.includes("B")) return { version: "B" };
  return { version: "A", repeatOfVersion: "A" };
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const SESSION_ID = new RegExp(`^chk_([a-z0-9-]{1,60})_(A|B)_(${UUID})$`);
export const isUuid = (value: unknown): value is string => typeof value === "string" && new RegExp(`^${UUID}$`).test(value);

/** The id carries the exam and version, so a question can be served even if the server forgot the session. */
export const sessionIdFor = (exam: string, version: Version, uuid: string) => `chk_${exam}_${version}_${uuid}`;

export function parseSessionId(id: string): { exam: string; version: Version } | null {
  const match = SESSION_ID.exec(id);
  return match ? { exam: match[1], version: match[2] as Version } : null;
}

/** FNV-1a then mulberry32: the same session always sees the same option order. */
export function seededRandom(seed: string): () => number {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Where each question's right answer goes: positions 0–3 dealt round-robin, then shuffled, so across the
 * 10 questions every letter is right two or three times. "Always pick B" can never pass.
 */
export const answerSlots = (random: () => number, count = CHECK_LENGTH, width = 4) =>
  shuffled(Array.from({ length: count }, (_, i) => i % width), random);

/** Puts the single right option at `slot` and shuffles the rest around it. Multi-answer questions just shuffle. */
export function arrangeOptions(options: readonly QuestionOption[], correctIds: string[], slot: number, random: () => number) {
  if (correctIds.length !== 1) return shuffled(options, random);
  const right = options.find((option) => option.id === correctIds[0])!;
  const rest = shuffled(
    options.filter((option) => option !== right),
    random,
  );
  const at = slot % options.length;
  return [...rest.slice(0, at), right, ...rest.slice(at)];
}

/** Marks a question lost; the section losing the most is the one "costing you the most". Ties go to the heavier section. */
export function topSection(misses: { section: string; correct: boolean }[], weights: Record<string, number>): string | undefined {
  const lost = new Map<string, number>();
  for (const { section, correct } of misses) if (!correct) lost.set(section, (lost.get(section) ?? 0) + 1);
  return [...lost.entries()].sort((a, b) => b[1] - a[1] || (weights[b[0]] ?? 0) - (weights[a[0]] ?? 0))[0]?.[0];
}
