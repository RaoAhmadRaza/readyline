/**
 * The status pages' styles, as text: global-error.tsx has to carry its own, and this way there is one copy.
 * They also stay out of the stylesheets of every other page (Next sends error.tsx and not-found.tsx with all of them).
 * The values after the commas are for global-error, where the site's own stylesheet isn't loaded.
 */
export const STATUS_CSS = `
.status {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-rows: 2fr auto 3fr;
  justify-items: center;
  min-height: 70vh;
  padding: 48px 24px;
  overflow: hidden;
  background: #f3f8ff;
  color: #032d60;
  font-family: var(--font-body, ui-sans-serif, system-ui, sans-serif);
  text-align: center;
}
.status *, .status *::before { box-sizing: border-box; }
.sky-quiet { position: absolute; inset: 0; z-index: -1; color: #8ed0ff; pointer-events: none; }
.sky-quiet [data-cloud] { position: absolute; opacity: 0.3; }
.sky-quiet svg { display: block; width: 100%; }
.status-col { grid-row: 2; display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 560px; }
.status-figure { margin-bottom: 32px; }
.status-figure img, .status-figure svg { display: block; max-height: 200px; }
.status-lcd {
  position: relative;
  display: grid;
  place-items: center;
  width: 200px;
  height: 96px;
  border: 2px solid #a7b392;
  border-radius: 14px;
  background: #b9c4a6;
  box-shadow: inset 0 2px 4px rgb(31 42 20 / 0.18);
  color: #1f2a14;
  font-family: var(--font-dseg7), var(--font-jetbrains, ui-monospace), ui-monospace, monospace;
  font-size: 56px;
  font-weight: 700;
  line-height: 1;
}
/* The unlit segments behind the value, as on a real LCD. */
.status-lcd::before { content: "888"; grid-area: 1 / 1; opacity: 0.1; }
.status-lcd-value { grid-area: 1 / 1; }
.status-lcd::before, .status-lcd-value { transform: skewX(-6deg); }
.status-title {
  width: max-content;
  max-width: calc(100vw - 48px);
  margin: 32px 0 0;
  font-family: var(--font-display, ui-sans-serif, system-ui, sans-serif);
  font-size: 48px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.02em;
  text-wrap: balance;
  outline: none;
}
.status .status-title:focus-visible { outline: none; box-shadow: none; }
.status-line { margin: 12px 0 0; min-height: 1.5em; color: #4a5b78; font-size: 19px; font-weight: 500; line-height: 1.5; text-wrap: balance; }
.status-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 56px;
  margin-top: 32px;
  padding: 8px 32px;
  border: 0;
  border-radius: 28px;
  background: #a6e9c5;
  color: #032d60;
  font: inherit;
  font-size: 19px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}
.status-primary svg { width: 22px; height: 22px; scale: -1 1; } /* the arrow turns clockwise */
.status-links { display: flex; flex-wrap: wrap; justify-content: center; margin: 10px 0 0; padding: 0; list-style: none; }
.status-links li + li::before { content: "·"; margin: 0 14px; color: #4a5b78; }
.status-links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: #0b5fd9;
  font-size: 16px;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}
.status-ref { min-height: 20px; margin: 22px 0 0; color: #4a5b78; font-family: var(--font-mono, ui-monospace, monospace); font-size: 13px; line-height: 20px; }
.status :is(a, button):focus-visible { outline: 2px solid #032d60; outline-offset: 2px; box-shadow: none; }
@media (hover: hover) {
  .status-primary:hover { background: #93dcb4; }
  .status-links a:hover { text-decoration-thickness: 2px; }
}
@media (max-width: 767px) {
  .status { padding-inline: 20px; }
  .status-lcd { width: 160px; height: 76px; font-size: 45px; }
  .status-title { width: auto; max-width: 100%; font-size: 32px; }
  .status-primary { width: 100%; max-width: 360px; }
  .sky-quiet [data-cloud] { scale: 1.6; }
  .sky-quiet [data-cloud]:nth-child(2) { top: auto !important; bottom: 2%; }
  .sky-quiet [data-cloud]:nth-child(n + 3) { display: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .status-primary { transition: background-color 120ms, transform 100ms; }
  .status-primary:active { transform: scale(0.98); }
  .status-primary[aria-busy] svg { rotate: 180deg; transition: rotate 180ms; }
  .status-links a { transition: text-decoration-thickness 100ms; }
  .status-lcd::before { animation: status-lcd-all 120ms steps(1, end); }
  .status-lcd-value { animation: status-lcd-wait 120ms steps(1, end); }
}
@keyframes status-lcd-all { from { opacity: 1; } }
@keyframes status-lcd-wait { from { opacity: 0; } }

/* The site header, solid: there is no hero under it here. */
.status-shell .nav { height: 64px; background: #0b5fd9; box-shadow: 0 8px 24px -8px rgb(3 45 96 / 0.25); }
.status-shell .nav-wordmark { scale: 0.8235; }
.status-shell { display: flex; flex-direction: column; min-height: 100vh; }
.status-shell main { flex: 1; display: grid; padding-top: 64px; background: #f3f8ff; }
`;
