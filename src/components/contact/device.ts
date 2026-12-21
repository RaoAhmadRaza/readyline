/** This device's sends in the last hour, kept in localStorage so a reload doesn't reset the limit. */
const KEY = "rl:contact-sends";
const HOUR = 3_600_000;

export function recentSends(now: number): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((at): at is number => typeof at === "number" && now - at < HOUR) : [];
  } catch {
    return []; // storage blocked or the value is damaged: the server's limits still apply
  }
}

export function recordSend(now: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...recentSends(now), now]));
  } catch {
    // storage blocked (private mode): the server's limits still apply
  }
}
