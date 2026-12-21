import assert from "node:assert/strict";
import { test } from "node:test";
import { cardOrder, itemListJsonLd, topSections } from "../src/components/exams/logic.ts";
import { progressScript } from "../src/components/exams/progressScript.ts";
import { parseVoteView, voteView } from "../src/data/vote.ts";

const card = (slug, status = "active") => ({ slug, shortName: slug.toUpperCase(), status, sections: [] });

test("the top three sections are the heaviest, heaviest first", () => {
  const sections = [
    { name: "Setup", weight: 11 },
    { name: "App dev", weight: 53 },
    { name: "Site", weight: 12 },
    { name: "Data", weight: 24 },
  ];
  assert.deepEqual(topSections(sections).map(({ weight }) => weight), [53, 24, 12]);
  assert.equal(sections[0].name, "Setup"); // not mutated
});

test("active exams come first; otherwise the data order is kept", () => {
  const order = cardOrder([card("b", "coming-soon"), card("z"), card("a")]).map(({ slug }) => slug);
  assert.deepEqual(order, ["z", "a", "b"]);
});

test("ItemList JSON-LD lists only active exam pages, numbered from 1, with absolute URLs", () => {
  const list = itemListJsonLd([card("b2c"), card("soon", "coming-soon"), card("afsc")], "https://site.test");
  assert.equal(list["@type"], "ItemList");
  assert.deepEqual(list.itemListElement, [
    { "@type": "ListItem", position: 1, name: "B2C", url: "https://site.test/exams/b2c" },
    { "@type": "ListItem", position: 2, name: "AFSC", url: "https://site.test/exams/afsc" },
  ]);
});

test("vote results stay hidden below the threshold and with no votes", () => {
  assert.deepEqual(voteView({}, 50), { showResults: false });
  assert.deepEqual(voteView({ pd: 30, adm: 19 }, 50), { showResults: false });
  assert.deepEqual(voteView({ pd: 30, adm: 20 }, 50), {
    showResults: true,
    totals: [
      { id: "pd", pct: 60 },
      { id: "adm", pct: 40 },
    ],
  });
});

test("a malformed vote response means no results", () => {
  assert.deepEqual(parseVoteView(null), { showResults: false });
  assert.deepEqual(parseVoteView({ showResults: true }), { showResults: false });
  assert.deepEqual(parseVoteView({ showResults: true, totals: [{ id: "pd", pct: 140 }] }), { showResults: false });
  assert.deepEqual(parseVoteView({ showResults: true, totals: [{ id: "pd", pct: 60 }] }), { showResults: true, totals: [{ id: "pd", pct: 60 }] });
});

/** Runs the inline script against stub cards and storage. */
function runProgressScript(stored) {
  const cards = Object.keys(stored).map((slug) => {
    const attrs = { "data-exam": slug };
    const slots = { score: { textContent: "0" }, question: { textContent: "1" } };
    return {
      attrs,
      slots,
      getAttribute: (name) => attrs[name],
      setAttribute: (name, value) => (attrs[name] = value),
      querySelector: (selector) => slots[selector.match(/data-rl="(\w+)"/)[1]],
    };
  });
  const grid = { querySelectorAll: () => cards };
  const localStorage = { getItem: (key) => stored[key.replace("rl:exam:", "")] };
  new Function("document", "localStorage", progressScript)({ currentScript: { previousElementSibling: grid } }, localStorage);
  return Object.fromEntries(cards.map((c) => [c.attrs["data-exam"], c]));
}

test("progress script: marks each card and fills its chip from this device's storage", () => {
  const cards = runProgressScript({
    done: JSON.stringify({ check: { status: "finished", answered: 10, score: 6 } }),
    going: JSON.stringify({ check: { status: "in_progress", answered: 3 } }),
    fresh: null,
    junk: "{not json",
    evil: JSON.stringify({ check: { status: "finished", score: "<img>" } }),
  });
  assert.equal(cards.done.attrs["data-rl-state"], "check-finished");
  assert.equal(cards.done.slots.score.textContent, "6");
  assert.equal(cards.going.attrs["data-rl-state"], "check-progress");
  assert.equal(cards.going.slots.question.textContent, "4");
  assert.equal(cards.fresh.attrs["data-rl-state"], "none");
  assert.equal(cards.junk.attrs["data-rl-state"], "none");
  assert.equal(cards.evil.attrs["data-rl-state"], "none");
  assert.equal(cards.evil.slots.score.textContent, "0");
});
