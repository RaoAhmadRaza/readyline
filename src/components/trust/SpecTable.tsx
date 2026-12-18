"use client";

import { useRef, useState } from "react";
import { isNever, specRows } from "@/data/trust";

/** A pass mark, or a cross on the NEVER row. */
const Stamp = ({ isCross }: { isCross: boolean }) => (
  <span data-stamp aria-hidden="true" className="trust-stamp">
    <svg viewBox="0 0 32 32">
      <path d={isCross ? "M8 8 24 24M24 8 8 24" : "M6 17.5 13 24 26 9"} />
    </svg>
  </span>
);

/** Rows open on hover, keyboard focus, or a tap. The roles keep it a table after CSS changes its display. */
export function SpecTable() {
  const [openKey, setOpenKey] = useState<string>();
  const pointer = useRef("");
  const close = (k: string) => setOpenKey((open) => (open === k ? undefined : open));

  return (
    <div data-table-drift className="trust-table-slot">
      <table role="table" aria-labelledby="trust-title" data-table className="trust-table">
        <tbody role="rowgroup">
          {specRows.map((row, i) => {
            const { k, more, v } = row;
            const isOpen = openKey === k;
            return (
              <tr
                key={k}
                role="row"
                data-row
                data-open={isOpen || undefined}
                data-never={isNever(row) || undefined}
                className="trust-row"
                onPointerDown={({ pointerType }) => {
                  pointer.current = pointerType;
                }}
                onPointerEnter={({ pointerType }) => pointerType === "mouse" && setOpenKey(k)}
                onPointerLeave={({ pointerType }) => pointerType === "mouse" && close(k)}
              >
                <th role="rowheader" scope="row" data-label className="trust-label">
                  {k}
                </th>
                <td role="cell" className="trust-value">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`trust-more-${i}`}
                    className="trust-value-button"
                    onFocus={({ currentTarget }) => currentTarget.matches(":focus-visible") && setOpenKey(k)}
                    onBlur={() => close(k)}
                    onClick={({ detail }) => {
                      const isMouse = detail > 0 && pointer.current === "mouse"; // the pointer already opened it
                      if (!isMouse) setOpenKey(isOpen ? undefined : k);
                    }}
                  >
                    <span data-type>{v}</span>
                  </button>
                  <div id={`trust-more-${i}`} inert={!isOpen} className="trust-more">
                    <p>{more}</p>
                  </div>
                  <Stamp isCross={isNever(row)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
