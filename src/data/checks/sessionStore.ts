/** The anonymous guest id, set as an httpOnly cookie by the check (screen 4). */
export const GUEST_COOKIE = "rl_guest";

// ponytail: in-memory and per server process, so it forgets on restart; Supabase replaces it.
const latest = new Map<string, unknown>();

/** The check calls this on every answer and on finish. */
export const saveLatestSession = (guestId: string, exam: string, session: unknown) => latest.set(`${guestId}:${exam}`, session);

export const latestSession = (guestId: string, exam: string) => latest.get(`${guestId}:${exam}`) ?? null;

/** The sign-in calls this once the guest's check has moved into an account. */
export const forgetLatestSession = (guestId: string, exam: string) => latest.delete(`${guestId}:${exam}`);
