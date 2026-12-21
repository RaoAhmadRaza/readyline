import assert from "node:assert/strict";
import { test } from "node:test";
import { features, keyLines, plans, priceFaq } from "../src/data/pricing.ts";
import { cartLabel, formatDay, onePrice, pickerDefault, valueKind } from "../src/components/pricing/logic.ts";

test("every value type renders as its own kind", () => {
  assert.equal(valueKind(true), "yes");
  assert.equal(valueKind(false), "no");
  assert.equal(valueKind("Preview"), "pill");
  assert.equal(valueKind("Samples"), "pill");
  assert.equal(valueKind("All (400 original)"), "text");
  assert.equal(valueKind("3"), "text");
});

test("the picker starts on the exam last chosen, else the first sold", () => {
  const sold = ["b2c-commerce-developer", "agentforce-sales-consultant"];
  assert.equal(pickerDefault("agentforce-sales-consultant", sold), "agentforce-sales-consultant");
  assert.equal(pickerDefault("b2c-commerce-developer", sold), "b2c-commerce-developer");
  assert.equal(pickerDefault("platform-developer", sold), "b2c-commerce-developer");
  assert.equal(pickerDefault(null, sold), "b2c-commerce-developer");
  assert.equal(pickerDefault(undefined, sold), "b2c-commerce-developer");
});

test("the cart button's accessible name", () => {
  assert.equal(cartLabel("B2C Commerce Developer", 24, false), "Add to cart: B2C Commerce Developer full access, 24 dollars");
  assert.equal(cartLabel("B2C Commerce Developer", 24, true), "In your cart: B2C Commerce Developer. Open cart.");
  assert.equal(cartLabel("X", 1, false), "Add to cart: X full access, 1 dollar");
});

test("one price everywhere, or the build fails", () => {
  assert.deepEqual(onePrice([{ price: 24, currency: "USD" }, { price: 24, currency: "USD" }]), { price: 24, currency: "USD" });
  assert.throws(() => onePrice([{ price: 24, currency: "USD" }, { price: 29, currency: "USD" }]), /same price/);
  assert.throws(() => onePrice([{ price: 24, currency: "USD" }, { price: 24, currency: "EUR" }]), /same price/);
  assert.throws(() => onePrice([]), /same price/);
});

test("the data: 9 feature rows for every plan, 3 phone lines each, the spec's 5 questions", () => {
  assert.equal(features.length, 9);
  for (const feature of features) for (const { id } of plans) assert.ok(feature[id] !== undefined, `${feature.label} / ${id}`);
  for (const { id } of plans) assert.equal(keyLines[id].length, 3);
  assert.deepEqual(
    priceFaq.map(({ q }) => q),
    ["Is there a subscription?", "Why not lifetime access?", "Do you guarantee a pass?", "Can I try before paying?", "Why is tax added?"],
  );
  assert.equal(formatDay("2027-12-21"), "21 Dec 2027");
});
