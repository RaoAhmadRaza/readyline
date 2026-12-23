// Every guide link the app gives a learner must open a published section and, with a #topic, a published topic.
// An exam whose sections aren't written yet links to its overview instead, which shows them as "Coming soon".
import "./helpers/resolve-ts.mjs";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const { parseSectionFile } = await import("../src/components/guide-section/content.ts");
const { exams } = await import("../src/data/exams.ts");
const { b2cCommerceDeveloper } = await import("../src/data/exams/b2c-commerce-developer.ts");
const { agentforceSalesConsultant } = await import("../src/data/exams/agentforce-sales-consultant.ts");

const guides = new Map(
  exams.map(({ slug }) => [
    slug,
    readdirSync(`content/guide/${slug}`)
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => parseSectionFile(readFileSync(`content/guide/${slug}/${file}`, "utf8"), file)),
  ]),
);
const publishedOf = (slug) => guides.get(slug).filter(({ status }) => status === "published");
const targets = new Set(
  exams.flatMap(({ slug }) => {
    const base = `/exams/${slug}/guide`;
    return [base, ...publishedOf(slug).flatMap(({ section, topics }) => [`${base}/${section}`, ...topics.map(({ id }) => `${base}/${section}#${id}`)])];
  }),
);

test("each exam section links to its guide page once published, and to the overview until then", () => {
  for (const exam of [b2cCommerceDeveloper, agentforceSalesConsultant]) {
    const base = `/exams/${exam.slug}/guide`;
    for (const { name, guideHref } of exam.sections) {
      const page = publishedOf(exam.slug).find(({ title }) => title === name);
      assert.equal(guideHref, page ? `${base}/${page.section}` : base, name);
    }
  }
});

test("the question bank's list of unwritten guides is up to date", () => {
  const [, list] = /UNWRITTEN_GUIDES = new Set\(\[(.*?)\]\)/.exec(readFileSync("src/mocks/check/bank.ts", "utf8"));
  assert.deepEqual(JSON.parse(`[${list}]`), exams.map(({ slug }) => slug).filter((slug) => publishedOf(slug).length === 0));
});

test("question banks link only to guide pages and topics that exist", () => {
  // Read as text: the banks are server-only modules.
  const b2c = "/exams/b2c-commerce-developer/guide";
  const links = ["src/mocks/check/bank.ts", "src/mocks/answers.ts", "src/mocks/guideChecks.ts"].flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return [
      ...[...source.matchAll(/guide\(B2C, "([^"]+)"/g)].map(([, path]) => `${b2c}/${path}`),
      ...[...source.matchAll(/\$\{(?:GUIDE|B2C)\}\/([a-z0-9-]+(?:#[a-z0-9-]+)?)`/g)].map(([, path]) => `${b2c}/${path}`),
      ...[...source.matchAll(/\bat\("([^"]+)", "([^"]+)"/g)].map(([, section, id]) => `${b2c}/${section}#${id}`),
    ];
  });
  assert.ok(links.length > 20, "found the links");
  assert.deepEqual(links.filter((link) => !targets.has(link)), []);
});

test("there is one set of guide files", () => {
  for (const { slug } of exams) {
    assert.deepEqual(readdirSync(`content/guide/${slug}`).filter((file) => !file.endsWith(".mdx")), []);
  }
  assert.equal(existsSync("src/data/guideTopics.ts"), false);
});
