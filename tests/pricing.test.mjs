import assert from "node:assert/strict";
import { test } from "node:test";
import { features, keyLines, plans, priceFaq } from "../src/data/pricing.ts";
import { formatDay, priceOfOne, valueKind } from "../src/components/pricing/logic.ts";

test("every value type renders as its own kind", () => {
  assert.equal(valueKind(true), "yes");
  assert.equal(valueKind(false), "no");
  assert.equal(valueKind("Preview"), "pill");
  assert.equal(valueKind("Samples"), "pill");
  assert.equal(valueKind("All (400 original)"), "text");
  assert.equal(valueKind("3"), "text");
});

test("every exam has its own price: one price when they agree, else the lowest", () => {
  const format = (amount, currency) => `${amount} ${currency}`;
  assert.equal(priceOfOne([{ price: 24, currency: "USD" }, { price: 24, currency: "USD" }], format), "24 USD");
  assert.equal(priceOfOne([{ price: 24, currency: "USD" }, { price: 19, currency: "USD" }], format), "From 19 USD");
});

test("the data: 9 feature rows for every plan, 3 phone lines each, the 6 questions", () => {
  assert.equal(features.length, 9);
  for (const feature of features) for (const { id } of plans) assert.ok(feature[id] !== undefined, `${feature.label} / ${id}`);
  for (const { id } of plans) assert.equal(keyLines[id].length, 3);
  assert.deepEqual(
    priceFaq.map(({ q }) => q),
    ["Do I pay for each exam?", "Is there a subscription?", "Why not lifetime access?", "Do you guarantee a pass?", "Can I try before paying?", "Why is tax added?"],
  );
  assert.equal(formatDay("2027-12-21"), "21 Dec 2027");
});
