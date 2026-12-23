// A finished B2C check (version A) matching the spec's example: App dev 3 of 5, Setup 0 of 1, Data 2 of 3,
// Site 1 of 1; 6 of 10, with 3 "I don't know". Shared by the result e2e tests.
export const SLUG = "b2c-commerce-developer";
export const CHECK_KEY = `rl:check:${SLUG}`;

const ORDER = Array.from({ length: 10 }, (_, i) => `chk_b2c_a${String(i + 1).padStart(2, "0")}`);
// In check order: site, app, data, app, setup, app, data, app, data, app.
const OUTCOMES = ["right", "right", "right", "right", "dontKnow", "wrong", "right", "dontKnow", "dontKnow", "right"];

const result = (correct, dontKnow) => ({
  correct,
  dontKnow,
  correctOptionIds: ["o1"],
  verdict: correct ? "Correct. Sample verdict." : "Not quite. Sample verdict.",
  reasons: { o1: "Sample reason one.", o2: "Sample reason two.", o3: "Sample reason three.", o4: "Sample reason four." },
  source: { title: "Sample source", url: "https://example.com/source", checkedAt: "12 Dec 2026" },
  guide: { title: "Sample guide", href: "/guides/b2c-commerce-developer" },
});

export function finishedSession({ outcomes = OUTCOMES, extra = {} } = {}) {
  const now = Date.now();
  const answers = Object.fromEntries(
    ORDER.map((id, i) => {
      const correct = outcomes[i] === "right";
      const dontKnow = outcomes[i] === "dontKnow";
      return [id, { selected: dontKnow ? [] : [correct ? "o1" : "o2"], dontKnow, correct, result: result(correct, dontKnow), timeMs: 20000, at: new Date(now - 3600000 + i * 60000).toISOString() }];
    }),
  );
  return { id: "sess-r1", exam: SLUG, version: "A", current: 9, order: ORDER, startedAt: new Date(now - 3600000).toISOString(), answers, status: "finished", ...extra };
}
