import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BackBy } from "@/components/status/BackBy";
import { StatusPage } from "@/components/status/StatusPage";
import { StatusShell } from "@/components/status/StatusShell";
import { backByText, readMaintenance } from "@/config/maintenance";

export const metadata: Metadata = { title: "Updating | Readyline", robots: { index: false } };

// Rendered when asked for, so the end time is the flag's current one. It reads nothing else: no database, no sign-in.
export const instant = false;

const utcBackBy = (endsAt?: string) => backByText(endsAt, Date.now());

/** src/proxy.ts shows this at every URL, with a 503, while MAINTENANCE is on. */
export default async function MaintenancePage() {
  await connection();
  const { on, endsAt } = readMaintenance(process.env.MAINTENANCE);
  if (!on) notFound();
  const utcText = utcBackBy(endsAt);
  return (
    <StatusShell>
      <StatusPage
        lcd="---"
        title="We're updating Readyline."
        line={endsAt && utcText && <BackBy endsAt={endsAt} utcText={utcText} />}
        // An empty link is this same address again: it reloads, with or without JavaScript.
        primary={{ label: "Try again", href: "" }}
      />
    </StatusShell>
  );
}
