import { notFound } from "next/navigation";
import { IS_LAUNCH, openValues, problems } from "@/components/legal/load";

export const metadata = { title: "Legal: to confirm (dev)", robots: { index: false } };

/** Every open legal value with the file and line that sets it, and every other launch blocker. Never on the live site. */
export default function LegalTodo() {
  if (IS_LAUNCH) notFound();
  const others = problems.slice(openValues.length);
  return (
    <main style={{ maxWidth: "48rem", margin: "0 auto", padding: "3rem 1.25rem", lineHeight: 1.6 }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: "2rem", fontWeight: 800 }}>Legal: to confirm</h1>
      <p>/privacy and /terms can&rsquo;t launch until each of these is set. The launch build lists them too.</p>
      <h2 style={{ marginTop: "2rem", fontWeight: 700 }}>Open values ({openValues.length})</h2>
      <ul className="legal-todo" style={{ marginTop: "0.5rem", paddingLeft: "1.25rem", listStyle: "disc" }}>
        {openValues.map(({ key, name, file, line }) => (
          <li key={key}>
            {name} <code>{`${file}:${line}`}</code>
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <>
          <h2 style={{ marginTop: "2rem", fontWeight: 700 }}>Also blocking</h2>
          <ul style={{ marginTop: "0.5rem", paddingLeft: "1.25rem", listStyle: "disc" }}>
            {others.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
