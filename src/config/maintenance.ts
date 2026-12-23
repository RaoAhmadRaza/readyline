// The maintenance switch: the environment variable MAINTENANCE, e.g. {"on":true,"endsAt":"2026-12-23T14:00:00Z"}.
// Leave endsAt out when the end isn't known. Off when unset.

export type Maintenance = { on: boolean; endsAt?: string };

/** A damaged value is logged and counts as off: a typo must not close the site. */
export function readMaintenance(raw: string | undefined): Maintenance {
  if (!raw) return { on: false };
  let value: Partial<Maintenance> | null = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // reported below
  }
  if (typeof value !== "object" || value === null) {
    console.error("[maintenance] MAINTENANCE isn't valid JSON, so maintenance is off.");
    return { on: false };
  }
  if (value.on !== true) return { on: false };
  if (value.endsAt === undefined) return { on: true };
  if (typeof value.endsAt === "string" && !Number.isNaN(Date.parse(value.endsAt))) return { on: true, endsAt: value.endsAt };
  console.error("[maintenance] endsAt isn't a date, so the page shows no end time.");
  return { on: true };
}

const isAhead = (endsAt: string | undefined, now: number): endsAt is string => endsAt !== undefined && Date.parse(endsAt) > now;

/** The page's line, or null when the end is unknown or has passed. Without a time zone (no JavaScript): UTC, and says so. */
export function backByText(endsAt: string | undefined, now: number, timeZone?: string): string | null {
  if (!isAhead(endsAt, now)) return null;
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: timeZone ?? "UTC" }).format(Date.parse(endsAt));
  return timeZone ? `We expect to be back by ${time}, your time.` : `We expect to be back by ${time} UTC.`;
}

export const retryAfterSeconds = (endsAt: string | undefined, now: number) => (isAhead(endsAt, now) ? Math.ceil((Date.parse(endsAt) - now) / 1000) : null);
