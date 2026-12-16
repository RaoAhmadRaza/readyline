// Highlights the code samples with Shiki and writes plain tokens, so no highlighter ships or is installed with the site.
// Run after editing src/data/codeSamples.ts, from the project root:
//   npm install --no-save shiki@4.6.1 && node assets/source/reading/highlight.mjs
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { codeSamples } from "../../../src/data/codeSamples.ts";

// SHIKI_ROOT points at another folder that has Shiki installed; by default it is this project.
const require = createRequire(`${process.env.SHIKI_ROOT ?? process.cwd()}/package.json`);
const { codeToTokensBase } = await import(pathToFileURL(require.resolve("shiki")).href);

const OUT = "src/components/reading/tokens.generated.ts";
const KINDS = { "#D6FF3D": "key", "#8ED0FF": "string", "#E3EFFF": "comment" };

const theme = {
  name: "readyline",
  type: "dark",
  fg: "#FFFFFF",
  bg: "#021F45",
  settings: [
    { settings: { foreground: "#FFFFFF", background: "#021F45" } },
    { scope: ["keyword.control", "storage.type", "entity.name.tag", "variable.language.this", "support.type.object.module"], settings: { foreground: "#D6FF3D" } },
    { scope: ["string", "string punctuation"], settings: { foreground: "#8ED0FF" } },
    { scope: ["comment"], settings: { foreground: "#E3EFFF" } },
  ],
};

/** Joins neighbours of one kind, after marking the part of the line the question is about. */
const toTokens = (line, focus) => {
  const text = line.map((token) => token.content).join("");
  const kinds = line.flatMap((token) => Array(token.content.length).fill(KINDS[token.color?.toUpperCase()] ?? ""));
  const at = text.indexOf(focus);
  const marked = kinds.map((kind, i) => (at >= 0 && i >= at && i < at + focus.length ? "key" : kind));
  return [...text].reduce((tokens, char, i) => {
    const last = tokens.at(-1);
    if (last && last[1] === marked[i]) return [...tokens.slice(0, -1), [last[0] + char, last[1]]];
    return [...tokens, [char, marked[i]]];
  }, []);
};

const entries = await Promise.all(
  codeSamples.map(async ({ id, code, language, focus }) => {
    const lines = await codeToTokensBase(code, { lang: language === "ISML" ? "html" : "js", theme });
    return [id, lines.map((line) => toTokens(line, focus))];
  }),
);

await writeFile(
  OUT,
  `// Written by assets/source/reading/highlight.mjs. Don't edit by hand.
import type { CodeSample } from "@/data/codeSamples";

export type Token = [text: string, kind: "" | "key" | "string" | "comment"];

export const tokens: Record<CodeSample["id"], Token[][]> = ${JSON.stringify(Object.fromEntries(entries), null, 1)};
`,
);
console.log(`Wrote ${OUT}`);
