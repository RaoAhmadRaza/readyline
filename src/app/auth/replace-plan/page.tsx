import type { Metadata } from "next";
import { Suspense } from "react";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { ExamField } from "./ExamField";

export const metadata: Metadata = { title: "Replace your saved plan? · Readyline", robots: { index: false } };

const PILL = "inline-flex min-h-11 items-center justify-center rounded-full px-6 font-semibold";

/** After sign-in, when the account already has a plan for this exam. Static: the form posts to the server. */
export default function Page() {
  return (
    <main className="min-h-dvh bg-cloud text-navy">
      <AppTopBar backHref="/home" backLabel="Home" context="Your plan" contextNarrow="Plan" />
      <div className="mx-auto max-w-[640px] px-6 py-20">
        <h1 className="font-display text-4xl font-extrabold">Replace your saved plan?</h1>
        <p className="mt-4 text-lg text-slate">
          Your account already has a plan for this exam. Use the plan you just made, or keep the one you saved before.
        </p>
        <form method="post" action="/api/auth/replace-plan" className="mt-8 flex flex-wrap gap-3">
          <Suspense>
            <ExamField />
          </Suspense>
          <button type="submit" name="choice" value="replace" className={`${PILL} bg-chartreuse text-navy`}>
            Replace it
          </button>
          <button type="submit" name="choice" value="keep" className={`${PILL} border-2 border-navy text-navy`}>
            Keep my saved plan
          </button>
        </form>
      </div>
    </main>
  );
}
