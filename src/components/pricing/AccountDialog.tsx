"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useState, type FormEvent } from "react";

const BENEFITS = ["Your plan on any device", "Missed questions come back after 1, 3 and 7 days", "10 practice questions a day"];

/**
 * Stand-in for AccountOffer (screen 8, on the screen-02 branch): same intent, in a dialog.
 * ponytail: email sign-in isn't connected on this branch; swap the form for <AccountOffer intent={intent} /> at merge.
 */
export function AccountDialog({ intent }: { intent: "free-account" }) {
  const [message, setMessage] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    setIsInvalid(!isEmail);
    setMessage(
      isEmail
        ? "Email sign-in isn’t connected yet. Nothing was sent."
        : "That email doesn’t look right.",
    );
  };

  return (
    <Dialog.Root onOpenChange={() => {
        setMessage("");
        setIsInvalid(false);
      }}>
      <Dialog.Trigger className="pricing-button pricing-button-outline" data-intent={intent}>
        Create free account
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="pricing-backdrop" />
        <Dialog.Popup className="pricing-dialog">
          <Dialog.Title className="pricing-dialog-title">Create your free account</Dialog.Title>
          <Dialog.Description className="pricing-dialog-text">Email sign-in, no password and no card.</Dialog.Description>
          <ul className="pricing-dialog-list">
            {BENEFITS.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
          <form className="pricing-dialog-form" onSubmit={submit} noValidate>
            <label htmlFor="pricing-email">Email</label>
            <input id="pricing-email" name="email" type="email" autoComplete="email" required aria-invalid={isInvalid || undefined} aria-describedby="pricing-email-note" />
            <p id="pricing-email-note" className="pricing-dialog-note" role="status">
              {message}
            </p>
            <button type="submit" className="pricing-button pricing-button-mint">
              Email me a sign-in link
            </button>
          </form>
          <Dialog.Close className="pricing-dialog-close">Not now</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
