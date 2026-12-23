/**
 * How long a guest's progress lives on the device after the last answer. The privacy page prints it.
 * ponytail: screen 2's continue banner (src/lib/progress.ts PROGRESS_TTL_DAYS) still has its own 30; make it read this at merge.
 */
export const GUEST_TTL_DAYS = 30;
