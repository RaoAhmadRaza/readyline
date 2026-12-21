// This device's check result on the guide overview: the starting-point strip, each card's "at risk" tag and
// "Start here". Both functions are self-contained (nothing from module scope): the page inlines their source
// into its pre-paint scripts, so the first paint already shows the right state, and React runs the same code
// after a client-side navigation, when inline scripts don't run.
//
// The rule is screen 6's "points at risk": a section's exam questions × the share of its check answers that
// were wrong ("I don't know" counts as wrong), rounded; ranked by that, ties to the larger section.
// ponytail: a copy of src/lib/pointsAtRisk.ts on the screen-02 branch; import it from there once merged.

/** One published section: its slug, name and approximate exam questions. */
export type GuideSize = { slug: string; name: string; questions: number };

export type GuideView = {
  /** The section to start with, or null when no section lost marks. */
  top: { slug: string; name: string; n: number } | null;
  /** Marks at risk per section slug. Sections the check didn't ask about are left out. */
  risk: Record<string, number>;
};

/**
 * Reads the check's own copy (rl:check:<exam>, written by screen 4). Only a finished check counts.
 * `sectionOf` maps each check question id to its section slug. Stored data is untrusted: anything odd is null.
 */
export function guideView(raw: string | null, exam: string, sectionOf: Record<string, string>, sizes: GuideSize[]): GuideView | null {
  let session;
  try {
    session = JSON.parse(raw || "null");
  } catch {
    return null;
  }
  if (!session || session.exam !== exam || session.status !== "finished") return null;
  if (!Array.isArray(session.order) || session.order.length !== 10 || !session.answers) return null;

  const tally: Record<string, { asked: number; wrong: number }> = {};
  for (const id of session.order) {
    const answer = session.answers[id];
    if (!answer || typeof answer.correct !== "boolean") return null;
    const slug = sectionOf[id];
    if (!slug) continue;
    tally[slug] = tally[slug] || { asked: 0, wrong: 0 };
    tally[slug].asked += 1;
    if (!answer.correct) tally[slug].wrong += 1;
  }

  const rows = sizes
    .filter(({ slug }) => tally[slug])
    .map(({ slug, name, questions }) => {
      const exact = (questions * tally[slug].wrong) / tally[slug].asked;
      return { slug, name, questions, exact, n: Math.round(exact) };
    })
    .sort((a, b) => b.exact - a.exact || b.questions - a.questions);
  if (rows.length === 0) return null;

  const risk: Record<string, number> = {};
  rows.forEach(({ slug, n }) => {
    risk[slug] = n;
  });
  const first = rows[0];
  return { top: first.n > 0 ? { slug: first.slug, name: first.name, n: first.n } : null, risk };
}

/**
 * Writes a view into the page. `scope` is the part of the page that exists so far (the inline scripts run while
 * it is still being parsed). Text goes into elements the server already filled with a placeholder, so nothing
 * changes size.
 */
export function applyGuide(scope: ParentNode, view: GuideView | null) {
  const set = (selector: string, text: string) =>
    scope.querySelectorAll(selector).forEach((element) => {
      element.textContent = text;
    });
  if (view && view.top) {
    set('[data-g="top-name"]', view.top.name);
    set('[data-g="top-n"]', String(view.top.n));
    scope.querySelectorAll('[data-g="top-link"]').forEach((link) => {
      link.setAttribute("href", link.getAttribute("data-base") + view.top!.slug);
    });
  }
  scope.querySelectorAll("[data-g-card]").forEach((card) => {
    const slug = card.getAttribute("data-g-card") || "";
    const n = view ? view.risk[slug] : undefined;
    const isTop = !!(view && view.top && view.top.slug === slug);
    card.toggleAttribute("data-top", isTop);
    const slot = card.querySelector("[data-g-risk]");
    if (!slot) return;
    slot.setAttribute("data-g-risk", n === undefined ? "" : n > 0 ? "some" : "zero");
    const shown = n === undefined ? "" : n > 0 ? "≈ " + n + " at risk" : "0 at risk";
    const spoken = (n === undefined ? "" : n > 0 ? "about " + n + " marks at risk" : "no marks at risk") + (isTop ? ", start here" : "");
    slot.querySelectorAll('[data-g="risk"]').forEach((element) => {
      element.textContent = shown;
    });
    slot.querySelectorAll('[data-g="risk-sr"]').forEach((element) => {
      element.textContent = spoken;
    });
  });
}
