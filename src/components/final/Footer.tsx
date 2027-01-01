import "./footer.css";
import type { CSSProperties } from "react";
import { Grain } from "../hero/Grain";
import { Sky } from "../sky/Sky";
import { BackToTop } from "./BackToTop";
import { Year } from "./Year";

const LINKS = [
  { href: "/method", label: "Method" },
  { href: "/corrections", label: "Corrections" },
  { href: "/updates", label: "Updates" },
  { href: "/refunds", label: "Refunds" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export const Footer = () => (
  <footer className="footer">
    <Sky tone="lit" />
    <div className="footer-main">
      <a href="#top" aria-label="Readyline" className="footer-wordmark">
        {[..."Readyline"].map((letter, i) => (
          <span key={i} aria-hidden="true" style={{ "--letter": i } as CSSProperties}>
            {letter}
          </span>
        ))}
      </a>
      <nav aria-label="Footer" className="footer-links">
        {LINKS.map(({ href, label }) => (
          <a key={href} href={href} className="footer-link">
            {label}
          </a>
        ))}
      </nav>
      <p className="footer-note">Independent. Not affiliated with Salesforce.</p>
    </div>
    <div className="footer-end">
      <p>
        © <Year /> Readyline
      </p>
      <BackToTop />
    </div>
    <Grain />
  </footer>
);
