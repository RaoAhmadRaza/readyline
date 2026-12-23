"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { FlagIcon } from "@/components/question/icons";
import { openReport } from "@/components/report/ReportHost";
import type { Neighbour } from "./content";
import { useSection } from "./SectionClient";

/**
 * Stand-in for AccountOffer's compact variant (the plan-preview build, not on this branch yet). Same place,
 * same intent ("practice"); it sends nothing.
 * ponytail: replace with <AccountOffer variant="compact" intent="practice" /> once plan preview is merged.
 */
function AccountOfferStub() {
  const id = useId();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSentTo(String(new FormData(event.currentTarget).get("email")));
  };
  return (
    <form className="gs-offer-form" onSubmit={submit}>
      <input type="hidden" name="intent" value="practice" />
      <label htmlFor={`${id}-email`} className="gs-offer-label">
        Email
      </label>
      <div className="gs-offer-row">
        {/* The learner just asked for this form, so it takes focus. */}
        <input id={`${id}-email`} name="email" type="email" required autoComplete="email" autoFocus className="gs-offer-input" />
        <button type="submit" className="gs-pill gs-pill-mint">
          Send me a sign-in link
        </button>
      </div>
      <p className="gs-offer-note" role="status">
        {sentTo && `Accounts aren't switched on yet, so nothing was sent to ${sentTo}.`}
      </p>
    </form>
  );
}

function Practise({ exam, section, title, isSignedIn }: { exam: string; section: string; title: string; isSignedIn: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isOffering, setIsOffering] = useState(false);
  const label = `Practise ${title}`;

  if (isSignedIn) {
    return (
      <Link href={`/exams/${exam}/practice?section=${section}`} className="gs-practise">
        {label}
      </Link>
    );
  }

  const close = () => {
    setIsOpen(false);
    setIsOffering(false);
    trigger.current?.focus();
  };

  // Inline, not a modal: the guest asked for practice, so the answer sits right under the button.
  return (
    <Collapsible.Root open={isOpen} onOpenChange={(open) => (open ? setIsOpen(true) : close())}>
      <Collapsible.Trigger ref={trigger} className="gs-practise">
        {label}
      </Collapsible.Trigger>
      <Collapsible.Panel className="gs-offer">
        <p className="gs-offer-text">Practice needs a free account: 10 questions a day free, all of them with full access.</p>
        {isOffering ? (
          <AccountOfferStub />
        ) : (
          <div className="gs-offer-actions">
            <button type="button" className="gs-pill gs-pill-mint" onClick={() => setIsOffering(true)}>
              Create a free account
            </button>
            <button type="button" className="gs-link-button" onClick={close}>
              Not now
            </button>
          </div>
        )}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

function SectionCard({ exam, to, direction }: { exam: string; to: Neighbour; direction: "previous" | "next" }) {
  const isNext = direction === "next";
  return (
    <Link href={`/exams/${exam}/guide/${to.slug}`} className="gs-pager-card" data-direction={direction} rel={isNext ? "next" : "prev"}>
      <span className="gs-pager-label">
        {isNext ? `Section ${to.number} →` : `← Section ${to.number}`}
        <span className="sr-only">{isNext ? ", next section" : ", previous section"}</span>
      </span>
      <span className="gs-pager-name">{to.title}</span>
      <span className="gs-pager-weight">{to.weightPct}% of the exam</span>
    </Link>
  );
}

type Props = {
  section: string;
  title: string;
  previous: Neighbour | null;
  next: Neighbour | null;
  /** When the section was last checked: the version a report names. */
  lastChecked: string | null;
  isSignedIn: boolean;
};

export function SectionEnd({ section, title, previous, next, lastChecked, isSignedIn }: Props) {
  const { exam, current } = useSection();
  const report = (button: HTMLButtonElement) =>
    openReport(
      { kind: "guide", topicId: current.id, topicTitle: current.title, sectionSlug: section, sectionTitle: title, version: lastChecked ?? "draft" },
      button,
    );
  return (
    <div className="gs-end">
      <Practise exam={exam} section={section} title={title} isSignedIn={isSignedIn} />
      {(previous || next) && (
        <nav aria-label="Other sections" className="gs-pager">
          {previous && <SectionCard exam={exam} to={previous} direction="previous" />}
          {next && <SectionCard exam={exam} to={next} direction="next" />}
        </nav>
      )}
      <button type="button" className="gs-link-button gs-report" onClick={(event) => report(event.currentTarget)}>
        <FlagIcon className="gs-report-icon" />
        Found a mistake? Report it
      </button>
    </div>
  );
}
