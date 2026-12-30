"use client";

import { useId } from "react";
import { sendJson } from "@/components/app-dialog/useSending";
import type { PlanOf } from "@/components/plan-change/types";
import { Row } from "./Row";
import { SaveNote } from "./SaveNote";
import type { Settings } from "./types";
import { useRowSave } from "./useRowSave";

type ChoiceProps<K extends keyof Settings> = {
  of: PlanOf;
  name: string;
  setting: K;
  start: Settings[K];
  options: readonly { value: Settings[K]; label: string }[];
  hint?: string;
  /** Shows the choice on the page before it is saved, and the old one again if it can't be. */
  onShow?: (value: Settings[K]) => void;
};

/** One setting with two or three choices: radio buttons, saved as soon as one is chosen. */
export function Choice<K extends keyof Settings>({ of, name, setting, start, options, hint, onShow }: ChoiceProps<K>) {
  const id = useId();
  const { value, status, save, retry } = useRowSave(start, (next) => sendJson("PUT", "/api/account/settings", { ...of, [setting]: next }), onShow);
  return (
    <Row name={name} nameId={id} hint={hint} hintId={`${id}-hint`}>
      <span className="account-choice-line">
        <span role="radiogroup" aria-labelledby={id} aria-describedby={hint ? `${id}-hint` : undefined} className="account-choice">
          {options.map((option) => (
            <label key={option.label}>
              <input type="radio" name={id} checked={option.value === value} onChange={() => save(option.value)} />
              <span>{option.label}</span>
            </label>
          ))}
        </span>
        <SaveNote status={status} onRetry={retry} />
      </span>
    </Row>
  );
}
