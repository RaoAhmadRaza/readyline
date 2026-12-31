"use client";

import { Popover } from "@base-ui/react/popover";
import { KeyboardIcon } from "./icons";

const KEYS = [
  ["1–6", "Select option 1–6 (toggle when there are several answers)"],
  ["↑ / ↓", "Move between options"],
  ["Space", "Select the focused option"],
  ["X", "Rule out the focused option"],
  ["Enter", "Check answer; after checking, go to the next step"],
  ["Tab", "Options → I don't know → Check answer → Report"],
] as const;

type Props = {
  /** Rows a screen adds, such as the check's "N / Enter: next question". */
  extraKeys?: readonly (readonly [string, string])[];
  /** Rows this screen leaves out because the key does something else there. */
  withoutKeys?: readonly string[];
  side?: "top" | "bottom";
  align?: "start" | "end";
  className?: string;
};

/** Hidden on touch-only devices (see CSS): there are no keys to list. */
export function KeysPopover({ extraKeys = [], withoutKeys = [], side = "top", align = "start", className = "qc-keys" }: Props) {
  return (
    <Popover.Root>
      <Popover.Trigger className={className}>
        <KeyboardIcon className="qc-keys-icon" />
        <span>Keys</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side={side} align={align} sideOffset={8}>
          <Popover.Popup className="qc-popup qc-keys-popup">
            <Popover.Title className="qc-keys-title">Keyboard shortcuts</Popover.Title>
            <table className="qc-keys-table">
              <tbody>
                {[...KEYS.filter(([key]) => !withoutKeys.includes(key)), ...extraKeys].map(([key, does]) => (
                  <tr key={key}>
                    <th scope="row">
                      <kbd>{key}</kbd>
                    </th>
                    <td>{does}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
