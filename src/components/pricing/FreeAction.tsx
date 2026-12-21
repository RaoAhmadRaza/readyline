"use client";

import { useMockSession } from "@/mocks/session";
import { AccountDialog } from "./AccountDialog";

/** The Free card's button slot: the email dialog, or a quiet line once signed in. Same height either way. */
export function FreeAction() {
  const { signedIn } = useMockSession();
  return (
    <div className="pricing-action">
      {signedIn ? <p className="pricing-signed-in">You have a free account ✓</p> : <AccountDialog intent="free-account" />}
    </div>
  );
}
