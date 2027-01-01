import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { CorrectionsPage } from "@/components/trustpages/CorrectionsPage";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Corrections: every fixed question | Readyline",
  description: "Every question we fixed, what was wrong, what changed and whether answers were rescored.",
  alternates: { canonical: "/corrections" },
};

export default function Page() {
  return (
    <SiteShell>
      <CorrectionsPage />
    </SiteShell>
  );
}
