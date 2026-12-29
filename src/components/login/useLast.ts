import { useState } from "react";

/** `value`, or the last one before it became null: what to show while something fades out. */
export function useLast<T>(value: T | null) {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
