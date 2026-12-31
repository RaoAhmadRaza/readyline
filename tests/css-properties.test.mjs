import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import test from "node:test";

const ROOT = "src/components";
const files = readdirSync(ROOT, { recursive: true })
  .filter((path) => /\.(css|tsx?)$/.test(path))
  .map((path) => ({ section: path.split(sep)[0], text: readFileSync(join(ROOT, path), "utf8") }));

// @property applies to the whole page, so a shared name silently breaks the other section's values.
test("a section never registers a CSS property that another section uses", () => {
  const clashes = files.flatMap(({ section, text }) =>
    [...text.matchAll(/@property\s+(--[\w-]+)/g)].flatMap(([, name]) =>
      files.filter((other) => other.section !== section && new RegExp(`${name}(?![\\w-])`).test(other.text)).map((other) => `${section} registers ${name}, also used in ${other.section}`),
    ),
  );
  assert.deepEqual([...new Set(clashes)], []);
});
