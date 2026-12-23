import "server-only";
import { codeToTokensBase, type ThemeRegistrationRaw } from "shiki";
import type { Token } from "@/components/reading/tokens.generated";

// The code-reading section's Shiki theme (assets/source/reading/highlight.mjs). Its colours are only markers:
// each token becomes a kind ("key", "string", "comment") and CSS colours it, so app pages show keywords in mint
// and print gets a light palette from the same markup.
// ponytail: the theme is repeated from highlight.mjs, a build script that can't be imported; share it if a
// third copy appears.
const KINDS: Record<string, Token[1]> = { "#D6FF3D": "key", "#8ED0FF": "string", "#E3EFFF": "comment" };

const THEME: ThemeRegistrationRaw = {
  name: "readyline",
  type: "dark",
  fg: "#FFFFFF",
  bg: "#021F45",
  settings: [
    { settings: { foreground: "#FFFFFF", background: "#021F45" } },
    {
      scope: ["keyword.control", "storage.type", "entity.name.tag", "variable.language.this", "support.type.object.module"],
      settings: { foreground: "#D6FF3D" },
    },
    { scope: ["string", "string punctuation"], settings: { foreground: "#8ED0FF" } },
    { scope: ["comment"], settings: { foreground: "#E3EFFF" } },
  ],
};

/** ISML has no grammar of its own; HTML's is close enough for tags and attributes. */
const LANGS: Record<string, string> = { js: "js", isml: "html", html: "html", json: "json", xml: "xml" };

/** Runs at build only: the page is prerendered, so no highlighter ships to the browser. */
export async function highlight(code: string, lang: string): Promise<Token[][]> {
  "use cache";
  const grammar = LANGS[lang];
  if (!grammar) throw new Error(`Guide: no highlighting for lang="${lang}". Use one of ${Object.keys(LANGS).join(", ")}.`);
  const lines = await codeToTokensBase(code, { lang: grammar as "js", theme: THEME });
  // Neighbours of one kind are joined, so a line is a handful of spans.
  return lines.map((line) =>
    line.reduce<Token[]>((tokens, { content, color }) => {
      const kind = KINDS[color?.toUpperCase() ?? ""] ?? "";
      const last = tokens.at(-1);
      return last && last[1] === kind ? [...tokens.slice(0, -1), [last[0] + content, kind]] : [...tokens, [content, kind]];
    }, []),
  );
}
