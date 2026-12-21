import { refunds } from "./load";
import { DocSections, TrustPageLayout } from "./TrustPageLayout";

/** Shown in development only, until legal review signs the wording off. */
const LEGAL_NOTE =
  process.env.NODE_ENV === "production" ? null : (
    <p className="tp-dev-banner" role="note">
      Wording to be checked against the payment provider&rsquo;s terms and local consumer law before launch.
    </p>
  );

export function RefundsPage() {
  return (
    <TrustPageLayout {...refunds} topics={refunds.sections} banner={LEGAL_NOTE}>
      <DocSections sections={refunds.sections} />
    </TrustPageLayout>
  );
}
