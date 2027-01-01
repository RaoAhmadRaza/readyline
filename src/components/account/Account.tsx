import "./account.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { checkoutPath } from "@/components/checkout/logic";
import { DeleteAccount } from "./DeleteAccount";
import { JumpList } from "./JumpList";
import { Login } from "./Login";
import { Looks } from "./Looks";
import { MyExam } from "./MyExam";
import { Refund } from "./Refund";
import { Row } from "./Row";
import type { AccountView } from "./types";

const CARDS = [
  { id: "my-exam", label: "My exam" },
  { id: "how-it-looks", label: "How it looks" },
  { id: "access", label: "Access and receipts" },
  { id: "login", label: "Login" },
  { id: "delete", label: "Delete my account" },
] as const;

const Card = ({ n, children }: { n: number; children: ReactNode }) => (
  <section id={CARDS[n].id} aria-labelledby={`${CARDS[n].id}-title`} className="account-card">
    <h2 id={`${CARDS[n].id}-title`}>{CARDS[n].label}</h2>
    {children}
  </section>
);

function Access({ view }: { view: AccountView }) {
  const { exam, isFree, access, receipts, hasMoreExams, refunds, sample } = view;
  return (
    <>
      <dl>
        {isFree && <Row name="Access">Free account. No card on file.</Row>}
        {access.map(({ value, note }) => (
          <Row key={value + note} name="Full access" hint={note}>
            {value}
          </Row>
        ))}
        {receipts.map(({ id, date, money }) => (
          <Row
            key={id}
            name="Receipt"
            hint={date}
            action={
              <Link href={`/account/receipts/${id}`} prefetch={false} className="account-link">
                View<span className="account-sr"> the receipt of {date}</span>
              </Link>
            }
          >
            {money}
          </Row>
        ))}
        {refunds.map((refund) => (
          <Refund key={refund.receipt + refund.exam.slug} of={{ exam: exam.slug, sample }} refund={refund} />
        ))}
      </dl>
      {isFree && (
        <Link href={checkoutPath([exam.slug])} prefetch={false} className="account-button" data-mint="">
          See full access
        </Link>
      )}
      {!isFree && hasMoreExams && (
        <Link href="/pricing" prefetch={false} className="account-button">
          Add another exam
        </Link>
      )}
    </>
  );
}

export function Account({ view }: { view: AccountView }) {
  const { email, newEmail, exam, settings, sample, isFree, refunds } = view;
  return (
    <main className="account">
      <div className="account-in">
        <h1 className="account-title">Account</h1>
        <JumpList items={CARDS} />
        <div className="account-cards">
          <Card n={0}>
            <MyExam view={view} />
          </Card>
          <Card n={1}>
            <Looks of={{ exam: exam.slug, sample }} settings={settings} />
          </Card>
          <Card n={2}>
            <Access view={view} />
          </Card>
          <Card n={3}>
            <Login email={email} newEmail={newEmail} />
          </Card>
          <div id={CARDS[4].id} className="account-delete">
            <DeleteAccount email={email} hasAccess={!isFree} hasRefundRequest={refunds.some(({ state }) => state === "requested")} />
          </div>
        </div>
        <p className="account-notice">Independent. Not affiliated with Salesforce.</p>
      </div>
    </main>
  );
}
