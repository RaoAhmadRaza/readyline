import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Link expired · Readyline", robots: { index: false } };

/** Where an unknown, used or expired sign-in link lands. */
export default function Page() {
  return (
    <main className="min-h-dvh bg-cloud text-navy">
      <div className="mx-auto max-w-[640px] px-6 py-20">
        <h1 className="font-display text-4xl font-extrabold">This link has expired</h1>
        <p className="mt-4 text-lg text-slate">Sign-in links work once, for one hour. Ask for a new one.</p>
        <Link
          href="/login"
          prefetch={false}
          className="mt-8 inline-flex min-h-14 items-center rounded-full bg-chartreuse px-8 text-lg font-semibold transition-colors duration-[120ms] hover:bg-[#93dfb6]"
        >
          Get a new link
        </Link>
      </div>
    </main>
  );
}
