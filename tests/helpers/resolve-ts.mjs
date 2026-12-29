// Lets `node --test` import TypeScript that uses the app's "@/" alias and extensionless imports.
// Import this first, then load the modules under test with `await import(...)`.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const SRC = new URL("../../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true }; // only a guard for the bundler
    if (/^next\/\w+$/.test(specifier)) return next(`${specifier}.js`, context); // Next's package has no exports map
    const spec = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
    const isLocal = spec.startsWith(".") || spec.startsWith("file:");
    if (isLocal && !/\.(m?[jt]s|json)$/.test(spec)) {
      for (const ext of [".ts", "/index.ts"]) {
        const url = new URL(spec + ext, context.parentURL);
        if (existsSync(fileURLToPath(url))) return next(url.href, context);
      }
    }
    return next(spec, context);
  },
});
