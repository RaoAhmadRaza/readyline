// Release watch (/updates). Dates must come from Salesforce's public release calendar; the pills show no date
// until they are filled, and the build warns.
export type Release = { name: string; status: "done" | "in_review" | "upcoming"; releaseDate: string | null };

export const RELEASES: Release[] = [
  { name: "Summer '26", status: "done", releaseDate: null },
  { name: "Winter '27", status: "done", releaseDate: null },
  { name: "Spring '27", status: "in_review", releaseDate: null },
];
