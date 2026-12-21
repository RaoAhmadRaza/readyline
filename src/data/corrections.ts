// The corrections log (/corrections). Starts empty: rows are added when a question is fixed, never as samples.
// The landing page's sample rows are illustrations and must not be copied here.
import type { Correction } from "@/components/trustpages/logic";

export const CORRECTIONS: Correction[] = [];

/** When the log opened: the page's "Last updated" until the first correction. */
export const CORRECTIONS_SINCE = "2026-12-21";
