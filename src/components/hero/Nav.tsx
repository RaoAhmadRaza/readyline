import { CartButton } from "../cart/CartButton";

const LINKS = [
  { href: "/exams", label: "Exams" },
  { href: "/method", label: "Method" },
  { href: "/pricing", label: "Pricing" },
  { href: "/login", label: "Log in" },
];

export const Nav = ({ startHref }: { startHref: string }) => (
  <header data-nav data-group="nav" className="nav">
    <div className="nav-inner">
      <a href="#top" data-intro data-nav-item className="nav-wordmark">
        Readyline
      </a>
      <nav aria-label="Main" className="flex items-center gap-2 md:gap-5 lg:gap-10 max-[22.4375rem]:gap-1">
        {LINKS.map(({ href, label }) => (
          <a key={href} href={href} data-intro data-nav-item className="nav-link whitespace-nowrap max-md:hidden">
            {label}
          </a>
        ))}
        <div data-intro data-nav-item>
          <CartButton />
        </div>
        <div data-intro data-nav-item data-magnetic="8">
          <a href={startHref} className="pill h-12 px-7 text-[22px] max-md:px-4 max-md:text-base max-[22.4375rem]:px-2.5 max-[22.4375rem]:text-sm">
            <span className="relative">Start free</span>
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
          {LINKS.map(({ href, label }) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </div>
      </nav>
    </div>
  </header>
);
