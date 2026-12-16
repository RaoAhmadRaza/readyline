import { JetBrains_Mono } from "next/font/google";

/** The layout loads JetBrains Mono at 500. The chips and pills here need the bold cut. */
export const monoBold = JetBrains_Mono({
  subsets: ["latin"],
  weight: "700",
  variable: "--font-mono-bold",
  preload: false,
});
