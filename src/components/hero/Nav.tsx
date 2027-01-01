import { InlineScript } from "@/components/exam/InlineScript";
import { SIGNED_IN_COOKIE } from "@/config/cookies";
import { CartButton } from "../cart/CartButton";
import { SignedInMark } from "./SignedInMark";

const LINKS = [
  { href: "/exams", label: "Exams" },
  { href: "/method", label: "Method" },
  { href: "/pricing", label: "Pricing" },
  { href: "/login", label: "Log in", isForGuests: true },
];

/** Before the first paint, so a learner never sees the guest's header: these pages are prebuilt for everyone. */
const markScript = `(function(e){if(document.cookie.split("; ").indexOf("${SIGNED_IN_COOKIE}=1")>-1)e.setAttribute("data-signed-in","")})(document.currentScript.previousElementSibling)`;

const PILL = "pill h-12 px-7 text-[22px] max-md:px-4 max-md:text-base max-[22.4375rem]:px-2.5 max-[22.4375rem]:text-sm";

/** Guests get "Log in" and "Start free"; a signed-in learner gets "Home" in place of both. */
export const Nav = ({ startHref }: { startHref: string }) => (
  <header data-nav data-group="nav" className="nav">
    <SignedInMark />
    <InlineScript code={markScript} />
    <div className="nav-inner">
      <a href="#top" data-intro data-nav-item className="nav-wordmark">
        Readyline
      </a>
      <nav aria-label="Main" className="flex items-center gap-2 md:gap-5 lg:gap-10 max-[22.4375rem]:gap-1">
        {LINKS.map(({ href, label, isForGuests }) => (
          <a key={href} href={href} data-intro data-nav-item className={`nav-link whitespace-nowrap max-md:hidden${isForGuests ? " nav-guest" : ""}`}>
            {label}
          </a>
        ))}
        <div data-intro data-nav-item>
          <CartButton />
        </div>
        <div data-intro data-nav-item data-magnetic="8">
          <a href={startHref} className={`nav-guest ${PILL}`}>
            <span className="relative">Start free</span>
          </a>
          <a href="/home" className={`nav-learner ${PILL}`}>
            <span className="relative">Home</span>
          </a>
        </div>
        <button
          type="button"
          popoverTarget="nav-menu"
          aria-label="Menu"
          data-intro
          data-nav-item
          className="nav-menu-button md:hidden"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M4 8h16M4 16h16" />
          </svg>
        </button>
        <div id="nav-menu" popover="auto" className="nav-menu">
          {LINKS.map(({ href, label, isForGuests }) => (
            <a key={href} href={href} className={isForGuests ? "nav-guest" : undefined}>
              {label}
            </a>
          ))}
        </div>
      </nav>
    </div>
  </header>
);
