import type { Metadata } from "next";
import Link from "next/link";

// Placeholder for the account offer (screen 8), opened by "Save it free" on the continue banner.
export const metadata: Metadata = { title: "Save your plan · Readyline", robots: { index: false } };

export default function Page() {
  return (
    <main className="mx-auto max-w-[640px] px-6 py-24 text-navy">
      <h1 className="font-display text-4xl font-extrabold">Save your plan free</h1>
      <p className="mt-4 text-lg text-slate">Accounts are coming soon. Until then, your plan stays on this device.</p>
      <Link href="/exams" prefetch={false} className="mt-8 inline-block font-semibold underline underline-offset-4">
        Back to exams
      </Link>
    </main>
  );
}
