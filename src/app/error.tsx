"use client";

import { ErrorState } from "@/components/status/ErrorState";
import { StatusShell } from "@/components/status/StatusShell";

/** Any page that fails, inside the site header and footer. `retry` fetches the server parts again, then renders. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <StatusShell>
      <ErrorState error={error} onRetry={retry} />
    </StatusShell>
  );
}
