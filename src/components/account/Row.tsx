import type { ReactNode } from "react";

type RowProps = {
  name: string;
  /** For a group of choices that this row names. */
  nameId?: string;
  children: ReactNode;
  hint?: ReactNode;
  hintId?: string;
  action?: ReactNode;
};

/** One row of a card: a name, its value and one action. */
export const Row = ({ name, nameId, children, hint, hintId, action }: RowProps) => (
  <div className="account-row">
    <dt id={nameId}>{name}</dt>
    <dd className="account-value">
      {children}
      {hint && (
        <p id={hintId} className="account-hint">
          {hint}
        </p>
      )}
    </dd>
    {action && <dd className="account-action">{action}</dd>}
  </div>
);

type ActionProps = { label: string; what?: string; /** Goes under the value on phones, not beside it. */ isLong?: boolean; onClick: () => void };

/** "Change", which a screen reader hears as "Change exam date". */
export const RowButton = ({ label, what, isLong, onClick }: ActionProps) => (
  <button type="button" className={isLong ? "account-link account-verb-long" : "account-link"} aria-haspopup="dialog" onClick={onClick}>
    {label}
    {what && <span className="account-sr"> {what}</span>}
  </button>
);
