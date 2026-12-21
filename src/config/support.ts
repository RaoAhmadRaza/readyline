// Support: one source of truth for the contact page, the landing FAQ and the sent state.
// The page's build check (src/app/contact/page.tsx) warns while the address ends in .example and fails if the
// reply promise is faster than we can keep.

export const SUPPORT = {
  email: "support@readyline.example",
  /** Also read by the landing FAQ, so the promise can't drift. */
  replyPromise: "within one working day",
  /** Decision to confirm: the time zone and days behind "one working day". */
  workingDays: { tz: "TBD", days: [1, 2, 3, 4, 5] },
  topics: [
    { value: "question", label: "A question or answer", showsRef: true },
    { value: "account", label: "My account" },
    { value: "payment", label: "Payment or receipt" },
    { value: "refund", label: "Refund" },
    { value: "other", label: "Something else" },
  ],
  message: { min: 20, max: 2000 },
  /** perDevicePerHour is the spec's proposal; the server limits are the real ones. */
  rateLimit: { perDevicePerHour: 5, perEmailPerHour: 5, perIpPerHour: 20, totalPerHour: 200, proposal: true },
  /** A send that takes longer counts as failed. */
  timeoutMs: 10_000,
} as const;

export type SupportConfig = typeof SUPPORT;
export type Topic = SupportConfig["topics"][number];
