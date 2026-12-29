"use client";

import { Toast } from "@base-ui/react/toast";
import { useEffect } from "react";
import { MIGRATED } from "@/lib/afterLogin";
import { forgetDrafts, forgetGuestCopies } from "./guestCopies";
import { CloseIcon, TickIcon } from "./icons";

const SHOW_MS = 6000;
const TEXT: Record<string, string> = { "1": "Your check and plan are here.", check: "Your check is here." };

/** After a login (`?migrated=…`): the account holds the guest's work now. Clears this device's copies, says so once. */
function Welcome() {
  const { add } = Toast.useToastManager();
  useEffect(() => {
    const url = new URL(window.location.href);
    const moved = url.searchParams.get(MIGRATED);
    if (moved === null) return;
    const hasMoved = Object.hasOwn(TEXT, moved);
    if (hasMoved) forgetGuestCopies();
    else if (moved === "plan") forgetDrafts();
    url.searchParams.delete(MIGRATED);
    history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
    if (hasMoved) add({ title: TEXT[moved] });
  }, [add]);
  return null;
}

function Toasts() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} className="menu-toast">
      <span className="menu-toast-tick">
        <TickIcon />
      </span>
      <Toast.Title className="menu-toast-title" />
      <Toast.Close className="menu-toast-close" aria-label="Close">
        <CloseIcon />
      </Toast.Close>
    </Toast.Root>
  ));
}

export function WelcomeToast() {
  return (
    <Toast.Provider timeout={SHOW_MS}>
      <Welcome />
      <Toast.Portal>
        <Toast.Viewport className="menu-toast-viewport">
          <Toasts />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
