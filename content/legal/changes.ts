// The dated log under each legal page. "Last updated" is the newest entry for that page.
// Material changes also get an /updates entry (kind: "rules", with a "Why:" paragraph).
import type { Change } from "../../src/components/legal/rules";

export const CHANGES: Change[] = [
  // ponytail: dated today; set both to the launch date when the pages go live.
  { date: "2026-12-21", page: "privacy", summary: "First version." },
  { date: "2026-12-21", page: "terms", summary: "First version." },
];
