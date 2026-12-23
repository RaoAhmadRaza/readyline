import "@/components/hero/hero.css"; // the site nav's styles
import "@/components/hero/responsive.css";
import "@/components/final/final.css"; // the footer's frame and colours live here, not in footer.css
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { Footer } from "@/components/final/Footer";
import { Nav } from "@/components/hero/Nav";

/** Next sends error.tsx and not-found.tsx with every page, so the cart's code is fetched only when one is shown. */
const CartDrawer = dynamic(() => import("@/components/cart/CartDrawer").then((module) => module.CartDrawer));

/** The site header and footer around a status page. */
export const StatusShell = ({ children }: { children: ReactNode }) => (
  <div className="status-shell">
    <Nav startHref="/exams" />
    <main>{children}</main>
    <Footer />
    <CartDrawer />
  </div>
);
