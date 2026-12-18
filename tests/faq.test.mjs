import assert from "node:assert/strict";
import test from "node:test";
import { faq, faqJsonLd, splitAnswer, VISIBLE_COUNT } from "../src/data/faq.ts";
import { createSearch, matchNotice } from "../src/components/faq/searchFaq.ts";

const searchFaq = createSearch(faq);
const indexOf = (question) => faq.findIndex(({ q }) => q === question);

test("four answers show at first and four wait behind the button", () => {
  assert.deepEqual([VISIBLE_COUNT, faq.length], [4, 8]);
});

test("every key phrase is in its answer, so it can be highlighted", () => {
  faq.forEach((item) => {
    const { before, key, after } = splitAnswer(item);
    assert.equal(before + key + after, item.a);
    assert.equal(key, item.key);
  });
});

test("the structured data says exactly what the page says, for all eight questions", () => {
  const data = JSON.parse(faqJsonLd());
  assert.equal(data["@type"], "FAQPage");
  assert.deepEqual(
    data.mainEntity.map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text]),
    faq.map(({ q, a }) => [q, a]),
  );
  assert.ok(!faqJsonLd().includes("<"));
});

test("an empty box, or only filler words, filters nothing", () => {
  ["", "  ", "?", "r", "is this", "what if it's"].forEach((text) => assert.equal(searchFaq(text), undefined, text));
});

test("the best match comes first", () => {
  const best = { refund: "What if it’s not for me?", phone: "Does it work on my phone?", official: "Is this official?", "real questions": "Are these real exam questions?", "am I ready": "How do you decide I’m ready?", "company receipt": "Can my company pay?", "is it free?": "What do I get for free?", org: "Do I need a Salesforce org?" };
  Object.entries(best).forEach(([text, question]) => assert.equal(searchFaq(text)?.[0], indexOf(question), text));
});

test("half-typed, plural and misspelt words still match", () => {
  assert.equal(searchFaq("refu")?.[0], 3);
  assert.equal(searchFaq("refunds")?.[0], 3);
  assert.equal(searchFaq("refnud")?.[0], 3);
  assert.equal(searchFaq("offical")?.[0], 0);
  assert.equal(searchFaq("phnoe")?.[0], 6);
});

test("a question nobody answered matches nothing", () => {
  ["parking", "weather tomorrow", "xyz"].forEach((text) => assert.deepEqual(searchFaq(text), [], text));
});

test("the result is announced in words", () => {
  assert.deepEqual([matchNotice(undefined), matchNotice([]), matchNotice([1]), matchNotice([1, 2])], ["", "No match. You can email us.", "1 answer matches", "2 answers match"]);
});
