import "@/components/hero/hero.css"; // the site nav's styles
import "@/components/hero/responsive.css";
import "@/components/hero/fan.css"; // the Lcd's base styles
import "@/components/final/final.css"; // the footer's frame and colours live here, not in footer.css
import "./result.css";
import type { ReactNode } from "react";
import { examMono } from "@/components/exam/fonts";
import { Footer } from "@/components/final/Footer";
import { Nav } from "@/components/hero/Nav";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { resultLcd } from "./fonts";

/** The site header and footer around a result screen: a static shell, the body is client-rendered. */
export const ResultShell = ({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) => (
  <div className={`result ${examMono.variable} ${resultLcd.variable}`}>
    <Nav startHref={`/exams/${slug}/check`} />
    <OfflineBar top={64} />
    <main tabIndex={-1} className="result-main">
      {children}
    </main>
    <Footer />
  </div>
);
