"use client";

import { useRef } from "react";

/** A plain form, so it works without JavaScript. With it, a second press can't spend the link twice. */
export function ContinueForm({ token, action = "/auth/callback", label = "Continue" }: { token: string; action?: string; label?: string }) {
  const isSent = useRef(false);
  return (
    <form
      method="post"
      action={action}
      onSubmit={(event) => {
        if (isSent.current) event.preventDefault();
        isSent.current = true;
      }}
    >
      <input type="hidden" name="token" value={token} />
      <button type="submit" className="login-send">
        {label}
      </button>
    </form>
  );
}
