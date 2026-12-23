"use client";

import { useSearchParams } from "next/navigation";

/** The exam from `?exam=`. Without JS the field is missing and the server uses the first waiting exam. */
export function ExamField() {
  return <input type="hidden" name="exam" value={useSearchParams().get("exam") ?? ""} />;
}
