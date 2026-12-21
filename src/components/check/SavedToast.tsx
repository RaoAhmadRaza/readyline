"use client";

import { Toast } from "@base-ui/react/toast";
import { useEffect } from "react";
import "./check.css";

const SHOW_MS = 4000;

function SavedNotice() {
  const { add } = Toast.useToastManager();
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("saved") !== "1") return;
    url.searchParams.delete("saved");
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    add({ title: "Saved. Continue any time on this device." });
  }, [add]);
  return null;
}

function SavedList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} className="check-toast">
      <Toast.Title className="check-toast-title" />
    </Toast.Root>
  ));
}

/** On the exam page: the check's "Leave" lands here with ?saved=1. Shows once, then takes the param off the URL. */
export function SavedToast() {
  return (
    <Toast.Provider timeout={SHOW_MS}>
      <SavedNotice />
      <Toast.Portal>
        <Toast.Viewport className="check-toast-viewport">
          <SavedList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
