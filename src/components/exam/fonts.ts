import { JetBrains_Mono } from "next/font/google";

/**
 * The layout loads JetBrains Mono without a preload (the landing hero doesn't need it first). Here labels, chips
 * and the sticker sit above the fold, and the late swap moved them, so this page preloads the same font.
 */
export const examMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-jetbrains",
});
