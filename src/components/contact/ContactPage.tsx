import "./contact.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { CloudShape } from "@/components/hero/Clouds";
import { numberWord } from "@/components/trustpages/logic";
import { REFUNDS } from "@/config/refunds";
import { SUPPORT } from "@/config/support";
import { SITE_URL } from "@/data/examCards";
import { ContactForm } from "./ContactForm";
import { CopyEmail } from "./CopyEmail";
import { CheckIcon, FlagIcon, ReturnIcon, ShieldIcon } from "./icons";
import { ReportQuestion } from "./ReportQuestion";
import { replyPromiseProblem } from "./rules";

// Checked when the page is built: the promise can't sound faster than we can keep, and the address must be real.
const PROMISE_PROBLEM = replyPromiseProblem(SUPPORT.replyPromise);
if (PROMISE_PROBLEM) {
  throw new Error(`[contact] SUPPORT.replyPromise says "${PROMISE_PROBLEM}". Promise a working day or longer (src/config/support.ts).`);
}
if (SUPPORT.email.endsWith(".example")) {
  console.warn(`[contact] The support address ${SUPPORT.email} is a placeholder. Set the real one in src/config/support.ts before launch.`);
}

export const CONTACT_SEO = {
  title: "Contact | Readyline",
  description: `Ask us anything. A person replies ${SUPPORT.replyPromise}.`,
};

/** Three still, faint clouds in the top band. */
const CLOUDS = [
  { left: "4%", top: "56px", width: "8%" },
  { left: "82%", top: "24px", width: "9%", flip: true },
  { left: "91%", top: "150px", width: "5%", flip: true },
];

const QUICK: { icon: ReactNode; title: string; text: string; link: string; href: string; action?: ReactNode }[] = [
  {
    icon: <FlagIcon />,
    title: "Found a mistake in a question?",
    text: "Use Report on the question. It goes straight to the person who checks it.",
    link: "How questions are checked",
    href: "/method#steps",
    action: <ReportQuestion />,
  },
  {
    icon: <ReturnIcon />,
    title: "Want a refund?",
    text: `Full refund within ${REFUNDS.windowDays} days if you started fewer than ${numberWord(REFUNDS.mockLimit)} mocks.`,
    link: "Refund rule",
    href: "/refunds",
  },
  { icon: <ShieldIcon />, title: "Is this official?", text: "No. We're independent.", link: "Our method", href: "/method" },
];

/** Safe inside a <script> tag: "<" can never close it. */
const toScriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: CONTACT_SEO.title,
  description: CONTACT_SEO.description,
  url: `${SITE_URL}/contact`,
  mainEntity: {
    "@type": "Organization",
    name: "Readyline",
    url: SITE_URL,
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: SUPPORT.email },
  },
};

export function ContactPage() {
  return (
    <main className="contact-page">
      <div className="contact-clouds" aria-hidden="true">
        {CLOUDS.map((cloud) => (
          <CloudShape key={cloud.left} {...cloud} />
        ))}
      </div>
      <div className="contact-col">
        <header className="contact-top">
          <p className="contact-eyebrow">Contact</p>
          <h1 className="contact-title">Ask us anything.</h1>
          <p className="contact-sub">A person replies {SUPPORT.replyPromise}.</p>
        </header>

        <section aria-labelledby="contact-quick" className="contact-quick">
          <h2 id="contact-quick" className="contact-label">
            Quick answers
          </h2>
          <ul className="contact-cards">
            {QUICK.map((card) => (
              <li key={card.href} className="contact-card">
                <span className="contact-card-icon">{card.icon}</span>
                <h3 className="contact-card-title">{card.title}</h3>
                <p className="contact-card-text">{card.text}</p>
                {card.action}
                {/* The link covers the whole card (::after), so the card reads once and clicks anywhere. */}
                <Link href={card.href} className="contact-card-link">
                  {card.link} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <CopyEmail email={SUPPORT.email} />

        <section aria-label="Send us a message" className="contact-box">
          <ContactForm />
          {/* After a send without JavaScript, the server redirects to /contact#sent and CSS shows this instead of the form. */}
          <div id="sent" className="contact-sent contact-static-sent">
            <span className="contact-sent-mark">
              <CheckIcon />
            </span>
            <h2 className="contact-sent-title">Sent.</h2>
            <p className="contact-sent-text">We&apos;ll reply {SUPPORT.replyPromise}.</p>
            <a href="/contact" className="contact-another">
              Send another
            </a>
          </div>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(jsonLd) }} />
    </main>
  );
}
