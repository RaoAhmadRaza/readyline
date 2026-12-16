import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const cabinet = localFont({
  src: "../fonts/CabinetGrotesk-Extrabold.woff2",
  weight: "800",
  variable: "--font-cabinet",
});

const general = localFont({
  src: "../fonts/GeneralSans-Variable.woff2",
  weight: "200 700",
  variable: "--font-general",
});

const dseg7 = localFont({
  src: "../fonts/DSEG7Classic-Bold.woff2",
  weight: "700",
  variable: "--font-dseg7",
  preload: false,
  adjustFontFallback: false,
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-jetbrains",
  preload: false,
});

export const metadata: Metadata = {
  title: "Readyline: know when you are ready for your certification exam",
  description:
    "Practice exams for Salesforce certification candidates. Four public rules decide when you are ready to book, and what to fix if you are not.",
};

export const viewport: Viewport = { themeColor: "#0b5fd9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cabinet.variable} ${general.variable} ${dseg7.variable} ${jetbrains.variable}`}
    >
      {/* Browser extensions such as ColorZilla add attributes to body before React loads. Covers this tag only. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
