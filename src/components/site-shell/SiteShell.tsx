import "@/components/hero/hero.css"; // the site nav's styles
import "@/components/hero/responsive.css";
import "@/components/final/final.css"; // the footer's frame and colours live here, not in footer.css
import "./site-shell.css";
import type { ReactNode } from "react";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Footer } from "@/components/final/Footer";
import { Nav } from "@/components/hero/Nav";

/** The site header and footer around a public page that brings its own <main>. */
export const SiteShell = ({ startHref = "/exams", before, children }: { startHref?: string; before?: ReactNode; children: ReactNode }) => (
  <div className="site-shell">
    {before}
    <Nav startHref={startHref} />
    {children}
    <Footer />
    <CartDrawer />
  </div>
);
