import Link from "next/link";
import "./app-bar.css";

type Props = { backHref: string; backLabel: string; context: string; contextNarrow: string };

/**
 * The slim bar for app screens that hide the site header: a way back on the left, where you are in the centre.
 * Same look as the check's top bar (screen 4); CheckTopBar can move onto this when the branches meet.
 */
export function AppTopBar({ backHref, backLabel, context, contextNarrow }: Props) {
  return (
    <header className="app-bar">
      <nav aria-label="Back">
        <Link href={backHref} prefetch={false} className="app-bar-back" aria-label={backLabel}>
          <svg viewBox="0 0 24 24" className="app-bar-icon" aria-hidden="true">
            <path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="app-bar-wide" aria-hidden="true">
            {backLabel}
          </span>
        </Link>
      </nav>
      {/* Decoration: the page's own h1 says the same for screen readers. */}
      <p className="app-bar-context" aria-hidden="true">
        <span className="app-bar-wide">{context}</span>
        <span className="app-bar-narrow">{contextNarrow}</span>
      </p>
      <div />
    </header>
  );
}
