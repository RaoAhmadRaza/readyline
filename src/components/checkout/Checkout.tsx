"use client";

import "./checkout.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCart } from "@/components/cart/cartStore";
import { AlertIcon, CheckIcon } from "@/components/contact/icons";
import { ChevronUpIcon } from "@/components/mock-exam/icons";
import { getSnapshot, noteFailure, ONLINE, serverError, subscribe } from "@/components/offline/connection";
import { Spinner } from "@/components/question/icons";
import { isExamOpen } from "@/data/exams/open";
import { EmailFirst } from "./EmailFirst";
import { ACCESS_LENGTH, checkoutPath, COMPANY_LIMITS, inWords, money, NO_COMPANY, NOTICE, PAYMENT_COMPANY, readCompany, REFUND_LINE, WHAT_YOU_GET } from "./logic";
import type { Company, Country, Draft, OrderItem, Quote } from "./types";
import { useQuote } from "./useQuote";

const URL_START = "/api/checkout";
const TIMEOUT_MS = 15_000;
const COMPANY_FIELDS: { key: keyof Company; label: string; autoComplete: string }[] = [
  { key: "name", label: "Company name", autoComplete: "organization" },
  { key: "address", label: "Address", autoComplete: "street-address" },
  { key: "taxNumber", label: "Tax number", autoComplete: "off" },
];
type Problem = "country" | "company" | "tick" | null;
type Trouble = "failed" | "total" | null;
const TROUBLE = {
  failed: "We couldn't open the payment page. Nothing was charged. Try again.",
  total: "The total changed. Check it, then press Pay again.",
};

const neverChanges = () => () => {};
/** False on the server and for the first paint: the cart is on this device. */
const useIsLoaded = () => useSyncExternalStore(neverChanges, () => true, () => false);

type Props = {
  /** The exams in the address. Null: the ones in the cart. */
  exams: string[] | null;
  catalog: (OrderItem & { /** "4 January 2028" when this learner has it already. */ until: string | null })[];
  currency: string;
  countries: Country[];
  country: string | null;
  quote: Quote | null;
  hasQuoteFailed: boolean;
  isGuest: boolean;
  draft: Draft | null;
  isSample: boolean;
};

export function Checkout(props: Props) {
  const cart = useCart();
  const isLoaded = useIsLoaded();
  const wanted = props.exams ?? cart.items.map(({ slug }) => slug);
  const chosen = props.catalog.filter(({ slug }) => wanted.includes(slug));
  const items = chosen.filter(({ slug, until }) => until === null && isExamOpen(slug));
  const closed = chosen.filter(({ slug, until }) => until === null && !isExamOpen(slug));
  const owned = chosen.filter(({ until }) => until !== null);
  const isWaiting = props.exams === null && !isLoaded;
  return (
    <main className="checkout">
      <div className="checkout-in">
        <h1 className="checkout-title">Checkout</h1>
        {isWaiting ? (
          <div className="checkout-card checkout-waiting-cart" aria-busy="true" />
        ) : items.length > 0 ? (
          <Order {...props} key={items.map(({ slug }) => slug).join()} items={items} owned={owned} closed={closed} />
        ) : owned.length > 0 ? (
          <section className="checkout-card checkout-message">
            <h2>{owned.length === 1 ? `You already have this until ${owned[0].until}.` : "You already have these."}</h2>
            {owned.length > 1 && owned.map(({ slug, name, until }) => <p key={slug}>{`${name}, until ${until}`}</p>)}
            <Link href="/home" prefetch={false} className="checkout-button">
              Go to home
            </Link>
          </section>
        ) : closed.length > 0 ? (
          <section className="checkout-card checkout-message">
            <h2>{inWords(closed.map(({ name }) => name))}: coming soon.</h2>
            <p>You can&apos;t buy it yet. Question 1 and the 10-question check are free.</p>
            <Link href={`/exams/${closed[0].slug}`} prefetch={false} className="checkout-button">
              Go to the exam page
            </Link>
          </section>
        ) : (
          <section className="checkout-card checkout-message">
            <h2>Your cart is empty.</h2>
            <Link href="/#guides" prefetch={false} className="checkout-button">
              Pick an exam guide
            </Link>
          </section>
        )}
        <p className="checkout-small">{NOTICE}</p>
      </div>
    </main>
  );
}

type OrderProps = Omit<Props, "catalog" | "exams"> & { items: OrderItem[]; owned: Props["catalog"]; closed: OrderItem[] };

function Order({ items, owned, closed, currency, countries, quote: firstQuote, hasQuoteFailed, isGuest, draft, isSample, ...props }: OrderProps) {
  const router = useRouter();
  const exams = items.map(({ slug }) => slug);
  const [country, setCountry] = useState(draft?.country ?? props.country);
  const [company, setCompany] = useState(draft?.company ?? NO_COMPANY);
  const [isCompanyOpen, setIsCompanyOpen] = useState(Boolean(draft?.company));
  const [isTicked, setIsTicked] = useState(draft?.isTicked ?? false);
  const [problem, setProblem] = useState<Problem>(null);
  const [trouble, setTrouble] = useState<Trouble>(null);
  const [isSending, setIsSending] = useState(false);
  /** Set in the same moment as the press, so a double click sends once. */
  const hasSent = useRef(false);
  const { quote, last, status, retry, replace } = useQuote(exams, country, firstQuote, hasQuoteFailed);
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  const email = useRef<HTMLInputElement>(null);
  const countryField = useRef<HTMLSelectElement>(null);
  const companyName = useRef<HTMLInputElement>(null);
  const tick = useRef<HTMLInputElement>(null);

  // Back from the payment page, the browser may show this page as it was, with the button still busy.
  useEffect(() => {
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (!persisted) return;
      hasSent.current = false;
      setIsSending(false);
      router.refresh(); // it may have been paid in the meantime
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [router]);

  function stop(which: Problem, field: HTMLElement | null) {
    setProblem(which);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  }

  async function pay() {
    if (hasSent.current) return;
    if (isGuest) return stop(null, email.current);
    if (isOffline || !navigator.onLine) return;
    if (!country) return stop("country", countryField.current);
    if (!quote) return;
    const details = readCompany(company);
    if (details === "name") {
      setIsCompanyOpen(true);
      return requestAnimationFrame(() => stop("company", companyName.current));
    }
    if (!isTicked) return stop("tick", tick.current);
    hasSent.current = true;
    setIsSending(true);
    setProblem(null);
    setTrouble(null);
    const isLeaving = await send(details, quote).catch((error: unknown) => {
      noteFailure(error);
      setTrouble("failed");
      return false;
    });
    if (isLeaving) return; // still busy until the next page is here
    hasSent.current = false;
    setIsSending(false);
  }

  /** True when the browser is on its way to another page. */
  async function send(details: Company | null, shown: Quote) {
    const response = await fetch(URL_START, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exams, country: shown.country, company: details, totalCents: shown.totalCents, startNow: true, sample: isSample }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const answer = (await response.json().catch(() => ({}))) as { url?: string; reason?: string; quote?: Quote };
    if (answer.url) {
      window.location.assign(answer.url);
      return true;
    }
    if (answer.reason === "total" && answer.quote) {
      replace(answer.quote);
      setTrouble("total");
      return false;
    }
    if (answer.reason === "login" || answer.reason === "owned") {
      window.location.reload(); // the server draws the page this learner should see
      return true;
    }
    throw serverError(URL_START, response.status);
  }

  const total = quote ?? (status === "loading" ? last : null);
  const totalText = total ? money(total.totalCents, currency) : null;
  const isPayOff = isGuest || isOffline || (country !== null && quote === null);
  const isMissing = (which: Problem) => problem === which;
  return (
    <div className="checkout-columns">
      <div className="checkout-left">
        <section className="checkout-card">
          <h2 className="checkout-heading">What you get</h2>
          <p className="checkout-exam">{inWords(items.map(({ name }) => name))}</p>
          {items.length > 1 && <p className="checkout-soft">For each exam:</p>}
          <ul className="checkout-gets">
            {WHAT_YOU_GET.map((line) => (
              <li key={line}>
                <span className="checkout-tick">
                  <CheckIcon />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </section>
        <section className="checkout-card checkout-not-for">
          <h2>Not for you if…</h2>
          <p>Your exam is this week, or you want a promise that you will pass. We don&apos;t give one.</p>
        </section>
      </div>

      <section className="checkout-card checkout-order" aria-labelledby="checkout-order">
        <h2 id="checkout-order" className="checkout-heading">
          Your order
        </h2>
        {isGuest && <EmailFirst next={checkoutPath(exams, country)} isOffline={isOffline} inputRef={email} />}
        {owned.map(({ slug, name, until }) => (
          <p key={slug} className="checkout-notice">{`You already have ${name} until ${until}, so it isn't in this order.`}</p>
        ))}
        {closed.map(({ slug, name }) => (
          <p key={slug} className="checkout-notice">{`${name} is coming soon, so it isn't in this order.`}</p>
        ))}
        <ul className="checkout-items">
          {items.map(({ slug, name, cents }) => (
            <li key={slug}>
              <span>
                <strong>{name}</strong>
                <span className="checkout-soft">Full access, {ACCESS_LENGTH}</span>
              </span>
              <strong>{money(cents, currency)}</strong>
            </li>
          ))}
        </ul>

        <label htmlFor="checkout-country" className="checkout-label">
          Country
        </label>
        <div className="checkout-select">
          <select
            ref={countryField}
            id="checkout-country"
            autoComplete="country"
            value={country ?? ""}
            aria-invalid={isMissing("country") || undefined}
            aria-describedby={isMissing("country") ? "checkout-country-problem" : undefined}
            onChange={({ target }) => {
              setCountry(target.value);
              setTrouble(null);
              if (isMissing("country")) setProblem(null);
            }}
          >
            {!country && (
              <option value="" disabled>
                Choose your country
              </option>
            )}
            {countries.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          <ChevronUpIcon />
        </div>
        {isMissing("country") && <ProblemLine id="checkout-country-problem">Choose your country, so we can work out the tax.</ProblemLine>}

        <div role="status">
          {isOffline && !isGuest && <p className="checkout-notice">Connect to pay.</p>}
          {!isOffline && status === "failed" && (
            <p className="checkout-notice">
              We couldn&apos;t work out the tax.{" "}
              <button type="button" className="checkout-again" onClick={retry}>
                Try again
              </button>
            </p>
          )}
        </div>
        {total && (
          <p className="checkout-tax" data-loading={status === "loading" || undefined}>
            <span>{total.tax.name}</span>
            <span>{money(total.tax.cents, currency)}</span>
          </p>
        )}
        <p className="checkout-total" aria-live="polite" aria-busy={status === "loading"} data-loading={status === "loading" || undefined}>
          <span>Total today</span>{" "}
          <strong>
            {totalText ?? (
              <>
                <span aria-hidden="true">–</span>
                <span className="sr-only">not known yet</span>
              </>
            )}
          </strong>
        </p>

        {!isGuest && (
          <>
            <details className="checkout-company" open={isCompanyOpen} onToggle={({ currentTarget }) => setIsCompanyOpen(currentTarget.open)}>
              <summary>
                Buying for a company?
                <ChevronUpIcon />
              </summary>
              <div className="checkout-fields">
                {COMPANY_FIELDS.map(({ key, label, autoComplete }) => (
                  <div key={key}>
                    <label htmlFor={`checkout-${key}`} className="checkout-label">
                      {label}
                    </label>
                    <input
                      ref={key === "name" ? companyName : undefined}
                      id={`checkout-${key}`}
                      type="text"
                      autoComplete={autoComplete}
                      maxLength={COMPANY_LIMITS[key]}
                      value={company[key]}
                      aria-invalid={(key === "name" && isMissing("company")) || undefined}
                      aria-describedby={key === "name" && isMissing("company") ? "checkout-company-problem" : undefined}
                      onChange={({ target }) => {
                        setCompany({ ...company, [key]: target.value });
                        if (isMissing("company")) setProblem(null);
                      }}
                    />
                    {key === "name" && isMissing("company") && <ProblemLine id="checkout-company-problem">Add the company name, or clear the other boxes.</ProblemLine>}
                  </div>
                ))}
              </div>
            </details>

            <div className="checkout-now">
              <input
                ref={tick}
                id="checkout-now"
                type="checkbox"
                checked={isTicked}
                aria-invalid={isMissing("tick") || undefined}
                aria-describedby={isMissing("tick") ? "checkout-now-problem checkout-now-wording" : "checkout-now-wording"}
                onChange={({ target }) => {
                  setIsTicked(target.checked);
                  if (isMissing("tick")) setProblem(null);
                }}
              />
              <span className="checkout-now-mark" aria-hidden="true">
                <CheckIcon />
              </span>
              <div>
                <label htmlFor="checkout-now">Start my access now</label>
                <p id="checkout-now-wording" className="checkout-tbc">
                  Legal wording to confirm
                </p>
                {isMissing("tick") && <ProblemLine id="checkout-now-problem">Tick this box to continue.</ProblemLine>}
              </div>
            </div>
          </>
        )}

        {/* On phones this bar is fixed to the bottom of the screen. */}
        <div className="checkout-bar">
          <p role="alert" className="checkout-trouble">
            {trouble && (
              <>
                <AlertIcon />
                {TROUBLE[trouble]}
              </>
            )}
          </p>
          <p className="checkout-bar-total" aria-hidden="true">
            <span>Total today</span>
            <strong>{totalText ?? "–"}</strong>
          </p>
          <button type="button" className="checkout-button checkout-pay" aria-disabled={isPayOff || undefined} aria-busy={isSending || undefined} onClick={pay}>
            {isSending ? (
              <>
                <Spinner />
                Opening…
              </>
            ) : (
              `Pay${totalText ? ` ${totalText}` : ""}`
            )}
          </button>
        </div>
        <p className="checkout-secure">You pay on {PAYMENT_COMPANY}&apos;s secure page. We never see your card.</p>
        <p className="checkout-refund">
          {REFUND_LINE}{" "}
          <Link href="/refunds" prefetch={false}>
            Refund details <span aria-hidden="true">→</span>
          </Link>
        </p>
      </section>
    </div>
  );
}

const ProblemLine = ({ id, children }: { id: string; children: string }) => (
  <p id={id} role="alert" className="checkout-problem">
    <AlertIcon />
    {children}
  </p>
);
