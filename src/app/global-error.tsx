"use client";

import { ErrorState } from "@/components/status/ErrorState";

const font = (family: string, url: URL, weight: string) => `@font-face{font-family:"${family}";src:url("${url.href}") format("woff2");font-weight:${weight};font-display:swap}`;

/** The root layout failed, so nothing it loads is here: this page brings its own fonts, with system ones behind them. */
const ROOT_CSS =
  font("RL Cabinet", new URL("../fonts/CabinetGrotesk-Extrabold.woff2", import.meta.url), "800") +
  font("RL General", new URL("../fonts/GeneralSans-Variable.woff2", import.meta.url), "200 700") +
  font("RL DSEG7", new URL("../fonts/DSEG7Classic-Bold.woff2", import.meta.url), "700") +
  `:root{--font-display:"RL Cabinet",ui-sans-serif,system-ui,sans-serif;--font-body:"RL General",ui-sans-serif,system-ui,sans-serif;--font-dseg7:"RL DSEG7";--font-mono:ui-monospace,monospace}` +
  `body{margin:0;background:#f3f8ff}.status{min-height:100vh!important}`;

export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="en">
      <head>
        <title>Something went wrong | Readyline</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style dangerouslySetInnerHTML={{ __html: ROOT_CSS }} />
      </head>
      <body>
        <main>
          <ErrorState error={error} onRetry={() => location.reload()} />
        </main>
      </body>
    </html>
  );
}
