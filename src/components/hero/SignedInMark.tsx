"use client";

import { useSignedInHint } from "@/lib/signedInHint";

/** Draws nothing: hero.css looks for it. The script beside it in Nav does the same before React loads. */
export const SignedInMark = () => <span hidden data-signed-in={useSignedInHint() ? "" : undefined} suppressHydrationWarning />;
