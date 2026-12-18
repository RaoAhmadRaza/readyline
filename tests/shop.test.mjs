import assert from "node:assert/strict";
import test from "node:test";
import { add, parseCart, remove } from "../src/components/cart/cart.logic.ts";
import { barWidths, nearest, parseFilter, parseResults, restingIndex, snapPoints } from "../src/components/shop/shop.logic.ts";
import { exams } from "../src/data/exams.ts";
import { formatPrice, products, voteOptions } from "../src/data/products.ts";

const SLUGS = products.map(({ slug }) => slug);

test("the shop and the hero describe the same exams", () => {
  const facts = ({ slug, name, cloud, meta }) => ({ slug, name, cloud, meta });
  assert.deepEqual(products.map(facts), exams.map(facts));
});

test("every product has six things inside", () => {
  products.forEach(({ inside }) => assert.equal(inside.length, 6));
});

test("prices show without cents", () => assert.equal(formatPrice(24, "USD"), "$24"));

test("the cart holds each product once and never changes the list it was given", () => {
  const empty = Object.freeze([]);
  const one = Object.freeze(add(empty, SLUGS[0]));
  assert.deepEqual(one, [SLUGS[0]]);
  assert.deepEqual(add(one, SLUGS[0]), [SLUGS[0]]);
  assert.deepEqual(remove(add(one, SLUGS[1]), SLUGS[0]), [SLUGS[1]]);
});

test("a saved cart drops unknown, repeated and broken entries", () => {
  assert.deepEqual(parseCart(JSON.stringify([SLUGS[1], "gone", SLUGS[1], 7]), SLUGS), [SLUGS[1]]);
  ["", "{", "null", '{"a":1}', null].forEach((raw) => assert.deepEqual(parseCart(raw, SLUGS), []));
});

test("the carousel stops at card starts and never past its end", () => {
  assert.deepEqual(snapPoints([0, 468, 936], 160), [0, -160]);
  assert.deepEqual(snapPoints([0, 408, 816], 900), [0, -408, -816]);
  assert.deepEqual(snapPoints([0, 468, 936], 0), [0]);
});

test("a release settles on the nearest stop", () => {
  assert.equal(nearest([0, -400, -700], -230), 1);
  assert.equal(nearest([0, -400, -700], 90), 0);
  assert.equal(nearest([0, -400, -700], -9999), 2);
});

test("a short deliberate swipe moves one card, a nudge springs back, a throw can go further", () => {
  const points = [0, -300, -600, -900];
  assert.equal(restingIndex(points, { from: 0, x: -80, landing: -100 }), 1);
  assert.equal(restingIndex(points, { from: 0, x: -20, landing: -30 }), 0);
  assert.equal(restingIndex(points, { from: 0, x: -200, landing: -640 }), 2);
  assert.equal(restingIndex(points, { from: 2, x: -520, landing: -510 }), 1);
  assert.equal(restingIndex(points, { from: 3, x: -980, landing: -1100 }), 3);
  assert.equal(restingIndex(points, { from: 0, x: 90, landing: 120 }), 0);
});

test("the address picks a filter, and anything unknown shows all", () => {
  assert.equal(parseFilter("?guides=sales"), "sales");
  assert.equal(parseFilter("?a=1&guides=commerce"), "commerce");
  ["", "?guides=", "?guides=admin"].forEach((search) => assert.equal(parseFilter(search), "all"));
});

test("the top vote fills 70% of its row and the rest keep their proportion", () => {
  assert.deepEqual(barWidths([12, 9, 6]), [70, 52.5, 35]);
  assert.deepEqual(barWidths([0, 0]), [0, 0]);
});

test("vote results from the server are used only when complete", () => {
  const results = voteOptions.map(({ id }, i) => ({ id, pct: 20 + i }));
  assert.deepEqual(parseResults({ results }, voteOptions).map(({ pct }) => pct), [20, 21, 22]);
  [null, {}, { results: results.slice(1) }, { results: [{ id: "pd", pct: "x" }] }].forEach((body) => assert.equal(parseResults(body, voteOptions), undefined));
});
