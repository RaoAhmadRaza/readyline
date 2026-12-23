import "@/components/hero/hero.css"; // the site nav's styles
import "@/components/hero/responsive.css";
import "@/components/final/final.css"; // the footer's frame and colours live here, not in footer.css
import "./preview.css";
import type { ReactNode } from "react";
import { examMono } from "@/components/exam/fonts";
import { Footer } from "@/components/final/Footer";
import { Nav } from "@/components/hero/Nav";
import { resultLcd } from "@/components/result/fonts";

/** The site header and footer around the plan preview: a static shell, the body is client-rendered. */
export const PreviewShell = ({ slug, children }: { slug: string; children: ReactNode }) => (
  <div className={`pp ${examMono.variable} ${resultLcd.variable}`}>
    <Nav startHref={`/exams/${slug}/check`} />
    <main className="pp-main">{children}</main>
    <Footer />
  </div>
);
