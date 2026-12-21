import { readFileSync } from "node:fs";
import path from "node:path";
import { checkCorrection, correctionsPage, EXAM_KEYS, type Correction } from "@/components/trustpages/logic";
import { CORRECTIONS } from "@/data/corrections";

const EXAMS = new Set(Object.keys(EXAM_KEYS));
const MAX_QUERY = 20;

/** Dev only, and only when asked for (?fixture=1): the three sample rows from the design. Never in production. */
function sampleRows(): Correction[] {
  if (process.env.NODE_ENV === "production") return [];
  const file = path.join(process.cwd(), "fixtures", "corrections.sample.json");
  return (JSON.parse(readFileSync(file, "utf8")) as Correction[]).map((row) => checkCorrection(row, "fixtures/corrections.sample.json"));
}

const fail = (error: string) => Response.json({ success: false, error }, { status: 400 });

/** GET /api/corrections?exam=b2c&ref=B2C-0142&page=1 → { items, total, page }. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const exam = params.get("exam") || undefined;
  const ref = params.get("ref") ?? "";
  const page = Number(params.get("page") ?? "1");
  if (exam && !EXAMS.has(exam)) return fail("Unknown exam.");
  if (ref.length > MAX_QUERY) return fail("Reference too long.");
  if (!Number.isInteger(page) || page < 1 || page > 1000) return fail("Bad page.");

  const rows = params.get("fixture") === "1" ? [...CORRECTIONS, ...sampleRows()] : CORRECTIONS;
  return Response.json({ success: true, page, ...correctionsPage(rows, { exam, q: ref, page }) });
}
