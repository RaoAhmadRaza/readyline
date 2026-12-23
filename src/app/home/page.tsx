import type { Metadata } from "next";
import { ForgetGuestCopies } from "./ForgetGuestCopies";

export const metadata: Metadata = { title: "Your home · Readyline", robots: { index: false } };

/** Placeholder for the signed-in home screen: proves the sign-in lands here. */
export default function Page() {
  return (
    <main className="min-h-dvh bg-cloud text-navy">
      <ForgetGuestCopies />
      <div className="mx-auto max-w-[640px] px-6 py-20">
        <h1 className="font-display text-4xl font-extrabold">Your home</h1>
        <section id="plan" aria-labelledby="plan-heading" className="mt-10">
          <h2 id="plan-heading" className="font-display text-2xl font-extrabold">
            Your plan
          </h2>
          <p className="mt-3 text-lg text-slate">Your saved plan shows here. The signed-in home screen is still to be built.</p>
        </section>
      </div>
    </main>
  );
}
