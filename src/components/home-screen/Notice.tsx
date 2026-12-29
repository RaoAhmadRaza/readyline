"use client";

import { useState, type ReactNode } from "react";
import { focusTitle, rememberClosed } from "./close";
import { CrossIcon } from "./icons";

/** One line above the cards that can be closed. */
export function Notice({ id, icon, children }: { id: string; icon: ReactNode; children: ReactNode }) {
  const [isClosed, setIsClosed] = useState(false);

  function close() {
    rememberClosed(id);
    setIsClosed(true);
    focusTitle();
  }

  return (
    <div className="hs-notice-slot" data-closed={isClosed || undefined} inert={isClosed}>
      <div className="hs-notice-clip">
        <div className="hs-notice">
          <span className="hs-task-icon">{icon}</span>
          <p>{children}</p>
          <button type="button" className="hs-close" onClick={close} aria-label="Close this message">
            <CrossIcon />
          </button>
        </div>
      </div>
    </div>
  );
}
