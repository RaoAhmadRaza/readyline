import type { ReactNode } from "react";

/** The centred card for "Time's up." and the other tab. It takes the focus, so it's read at once. */
export function MockNotice({ title, look, children }: { title: string; look: "time" | "tab"; children: ReactNode }) {
  return (
    <div className="mock-exam-card mock-exam-message" data-look={look} role="alert" tabIndex={-1} ref={(node) => node?.focus()}>
      <h2 className="mock-exam-message-title">{title}</h2>
      {children}
    </div>
  );
}
