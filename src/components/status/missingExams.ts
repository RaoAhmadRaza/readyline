// Exam names people asked for that we don't have, so the team can add redirects. No query string, no address.

export type MissingExam = { path: string; count: number; lastSeen: string };

/** Made-up URLs can't fill the memory: the path seen longest ago goes first. */
const MAX_PATHS = 200;

// ponytail: one process's memory, lost on restart; the log line is the lasting record. A table once Supabase is connected.
const globalStore = globalThis as typeof globalThis & { __rlMissingExams?: Map<string, MissingExam> };
const seen = (globalStore.__rlMissingExams ??= new Map());

export function noteMissingExam(path: string) {
  const entry = { path, count: (seen.get(path)?.count ?? 0) + 1, lastSeen: new Date().toISOString() };
  seen.delete(path); // back to the end of the line
  if (seen.size >= MAX_PATHS) seen.delete(seen.keys().next().value!);
  seen.set(path, entry);
  console.warn(`[missing exam] ${JSON.stringify(entry)}`);
}

export const missingExams = () => [...seen.values()].sort((a, b) => b.count - a.count);
