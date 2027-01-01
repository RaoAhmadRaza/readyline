import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { MethodPage } from "@/components/trustpages/MethodPage";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "How we make questions and decide you're ready | Readyline",
  description: "Who writes and checks our questions, the checks every question passes, and the exact rules behind “ready”.",
  alternates: { canonical: "/method" },
};

export default function Page() {
  return (
    <SiteShell>
      <MethodPage />
    </SiteShell>
  );
}
