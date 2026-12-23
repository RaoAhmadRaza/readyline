import localFont from "next/font/local";

/**
 * The layout loads DSEG7 without a preload. Here the score tile is above the fold and the late swap moved its
 * digits, so this page preloads the same file.
 */
export const resultLcd = localFont({
  src: "../../fonts/DSEG7Classic-Bold.woff2",
  weight: "700",
  variable: "--font-dseg7",
  adjustFontFallback: false,
});
