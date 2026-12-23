import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Link expired · Readyline", robots: { index: false } };

/** Where an unknown, used or expired sign-in link lands. */
export default function Page() {
  return (
    <main className="min-h-dvh bg-cloud text-navy">
      <div className="mx-auto max-w-[640px] px-6 py-20">
        <h1 className="font-display text-4xl font-extrabold">This link has expired</h1>
        <p className="mt-4 text-lg text-slate">Sign-in links work once, for one hour. Open your plan and ask for a new one.</p>
        <Link href="/exams" prefetch={false} className="mt-8 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Back to exams
        </Link>
      </div>
    </main>
  );
}
