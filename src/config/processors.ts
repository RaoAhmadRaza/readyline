// Who else sees learners' data. The privacy page renders this table; a test checks every data-sending SDK has a row.

export type Processor = {
  /** null until chosen. */
  name: string | null;
  role: string;
  /** Where its data is stored, e.g. "EU (Frankfurt)". null = to confirm. */
  region: string | null;
  chosen: boolean;
  /** Shown while not chosen. */
  label?: string;
  /** npm packages that send data to this processor. */
  packages: string[];
};

export const PROCESSORS: Processor[] = [
  { name: "Vercel", role: "Hosting", region: null, chosen: true, packages: ["@vercel/analytics", "@vercel/speed-insights"] },
  { name: "Supabase", role: "Database and sign-in", region: null, chosen: true, packages: ["@supabase/supabase-js", "@supabase/ssr"] },
  {
    name: null,
    role: "Payments and receipts",
    region: null,
    chosen: false,
    label: "Payment provider",
    packages: ["stripe", "@stripe/stripe-js", "@paddle/paddle-js", "@paddle/paddle-node-sdk"],
  },
  {
    name: null,
    role: "Sign-in links and replies",
    region: null,
    chosen: false,
    label: "Email sending",
    packages: ["resend", "postmark", "@sendgrid/mail", "nodemailer", "@aws-sdk/client-ses"],
  },
];

/** Packages known to send data off our servers. One of these in package.json needs a processor row. */
export const DATA_SENDING_PACKAGES = [
  ...PROCESSORS.flatMap(({ packages }) => packages),
  "@sentry/nextjs",
  "posthog-js",
  "mixpanel-browser",
  "@segment/analytics-next",
  "@google-analytics/data",
];
