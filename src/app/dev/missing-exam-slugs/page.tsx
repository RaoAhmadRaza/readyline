import { notFound } from "next/navigation";
import { connection } from "next/server";
import { IS_LAUNCH } from "@/config/launch";
import { missingExams } from "@/components/status/missingExams";

export const metadata = { title: "Missing exam names (dev)", robots: { index: false } };
export const instant = false;

/** Exam URLs that ended in a 404, most asked for first: add real old names to that exam's formerSlugs. Never on the live site. */
export default async function MissingExamSlugs() {
  await connection();
  if (IS_LAUNCH) notFound();
  const rows = missingExams();
  return (
    <main style={{ maxWidth: "48rem", margin: "0 auto", padding: "3rem 1.25rem", lineHeight: 1.6 }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: "2rem", fontWeight: 800 }}>Missing exam names</h1>
      <p>Since this server started. If one is an exam&rsquo;s confirmed old name, add it to formerSlugs in src/data/exams/.</p>
      {rows.length === 0 ? (
        <p>None yet.</p>
      ) : (
        <table style={{ marginTop: "1rem", width: "100%", textAlign: "left" }}>
          <thead>
            <tr>
              <th>Path</th>
              <th>Count</th>
              <th>Last seen (UTC)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ path, count, lastSeen }) => (
              <tr key={path}>
                <td style={{ overflowWrap: "anywhere" }}>{path}</td>
                <td>{count}</td>
                <td>{lastSeen}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
