"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppDialog } from "@/components/app-dialog/AppDialog";
import { SendTrouble } from "@/components/app-dialog/SendTrouble";
import { sendJson, useSending } from "@/components/app-dialog/useSending";
import type { PlanOf } from "@/components/plan-change/types";
import { SUPPORT } from "@/config/support";
import { REASON_LIMIT, REFUND_LINE, REPLY, REQUEST_SENT } from "./logic";
import { Row, RowButton } from "./Row";
import type { RefundView } from "./types";

const CHANGED = 409;

const Facts = ({ refund }: { refund: RefundView }) => (
  <>
    <p className="account-verdict">{refund.verdict}</p>
    <div className="account-facts">
      <b>{refund.facts}</b>
      <p>{REFUND_LINE}</p>
    </div>
  </>
);

type AskProps = { of: PlanOf; refund: RefundView; sending: ReturnType<typeof useSending>; onSent: () => void };

function Ask({ of, refund, sending, onSent }: AskProps) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const { isOffline, isSending, hasFailed, run } = sending;
  function submit(event: FormEvent) {
    event.preventDefault();
    void run(
      async () => {
        await sendJson("POST", "/api/account/refund", { ...of, receipt: refund.receipt, product: refund.exam.slug, reason });
        onSent();
        router.refresh();
      },
      // The rule changed under the open page, for example a second mock in another tab: read the reason.
      (status) => {
        if (status !== CHANGED) return false;
        router.refresh();
        return true;
      },
    );
  }
  return (
    <form onSubmit={submit}>
      <Facts refund={refund} />
      <label htmlFor="account-reason" className="app-dialog-label">
        What went wrong? <span>(optional)</span>
      </label>
      <textarea id="account-reason" className="app-dialog-field" rows={3} maxLength={REASON_LIMIT} value={reason} onChange={(event) => setReason(event.target.value)} />
      <p className="app-dialog-soft account-money">{refund.money} goes back to the card you paid with. Full access to {refund.exam.name} ends when the refund is issued.</p>
      <SendTrouble isOffline={isOffline} hasFailed={hasFailed} offline="Connect to send your request." failed="Couldn't send your request. Try again." />
      <div className="app-dialog-choices">
        <button type="submit" className="app-dialog-button" data-mint="" aria-busy={isSending} aria-disabled={isOffline || undefined}>
          {isSending ? "Sending…" : "Request refund"}
        </button>
      </div>
    </form>
  );
}

/** One exam that was bought: whether a refund is possible, why not, and the dialog that asks for it. */
export function Refund({ of, refund }: { of: PlanOf; refund: RefundView }) {
  const sending = useSending();
  const [isOpen, setIsOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const isRequested = isSent || refund.state === "requested";
  const close = () => {
    setIsOpen(false);
    sending.reset();
  };
  const isOpenRefund = refund.state === "open";
  const about = isOpenRefund ? "" : "about the refund";
  return (
    <>
      <Row
        name="Refund"
        hint={[refund.isNamed && `${refund.exam.name}.`, isRequested && REPLY].filter(Boolean).join(" ") || null}
        action={
          // The dialog stays open after sending, and its focus must have a button to go back to.
          !isRequested || isOpen ? <RowButton isLong label={isOpenRefund ? "Request a refund" : "See details"} what={refund.isNamed ? `${about} for ${refund.exam.name}`.trim() : about} onClick={() => setIsOpen(true)} /> : null
        }
      >
        {isRequested ? REQUEST_SENT : refund.line}
      </Row>
      <AppDialog title="Request a refund" isOpen={isOpen} isBusy={sending.isSending} onClose={close}>
        {isRequested ? (
          <>
            <p role="status" className="account-verdict">
              {REQUEST_SENT} {REPLY}
            </p>
            <div className="app-dialog-choices">
              <button type="button" className="app-dialog-button" onClick={close} autoFocus>
                Close
              </button>
            </div>
          </>
        ) : isOpenRefund ? (
          <Ask of={of} refund={refund} sending={sending} onSent={() => setIsSent(true)} />
        ) : (
          <>
            <Facts refund={refund} />
            <p className="account-anyway">
              Write to us anyway at{" "}
              <a href={`mailto:${SUPPORT.email}`} className="app-dialog-link">
                {SUPPORT.email}
              </a>
              . We look at every case.
            </p>
            <div className="app-dialog-choices">
              <button type="button" className="app-dialog-button" onClick={close}>
                Close
              </button>
            </div>
          </>
        )}
      </AppDialog>
    </>
  );
}
