// This device's marks at risk for one section, for the strip under the facts line. Both functions are
// self-contained (nothing from module scope): the page inlines their source into a pre-paint script, and the
// client runs the same code after a client-side navigation, when inline scripts don't run.
//
// The rule is screen 6's: the section's exam questions × the share of its check answers that were wrong
// ("I don't know" counts as wrong), rounded.
// ponytail: a one-section copy of the overview's guideView (src/components/guide/personalise.ts, not yet on
// this branch); call that once both are merged.

/** Null without a finished check for this exam, or when the check asked nothing from this section. Stored data is untrusted. */
export function riskFor(raw: string | null, exam: string, section: string, sectionOf: Record<string, string>, questions: number): number | null {
  let session;
  try {
    session = JSON.parse(raw || "null");
  } catch {
    return null;
  }
  if (!session || session.exam !== exam || session.status !== "finished") return null;
  if (!Array.isArray(session.order) || session.order.length !== 10 || !session.answers) return null;
  let asked = 0;
  let wrong = 0;
  for (const id of session.order) {
    const answer = session.answers[id];
    if (!answer || typeof answer.correct !== "boolean") return null;
    if (sectionOf[id] !== section) continue;
    asked += 1;
    if (!answer.correct) wrong += 1;
  }
  return asked === 0 ? null : Math.round((questions * wrong) / asked);
}

/** Shows the strip that fits, or none. The strip's text is fixed per variant; only the number is written. */
export function applyRisk(root: Element, n: number | null) {
  root.setAttribute("data-rl-risk", n === null ? "none" : n > 0 ? "some" : "zero");
  root.querySelectorAll('[data-gs="risk-n"]').forEach((element) => {
    element.textContent = n === null ? "" : String(n);
  });
}
