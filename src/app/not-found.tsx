import type { Metadata } from "next";
import { StatusPage } from "@/components/status/StatusPage";
import { StatusShell } from "@/components/status/StatusShell";

// Next adds robots: noindex to every not-found page itself.
export const metadata: Metadata = { title: "Page not found | Readyline" };

/** ponytail: there is no page listing every study guide yet, and the site nav links to none. The exams page leads to each one. */
const GUIDES_INDEX = "/exams";

export default function NotFound() {
  return (
    <StatusShell>
      <StatusPage
        lcd="404"
        title="This page isn't here."
        line="It may have moved when an exam was renamed."
        primary={{ label: "Go to the exams", href: "/exams" }}
        secondary={[
          { label: "Home", href: "/" },
          { label: "Study guides", href: GUIDES_INDEX },
        ]}
      />
    </StatusShell>
  );
}
