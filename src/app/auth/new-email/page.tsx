import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { ContinueForm } from "@/components/login/ContinueForm";
import "@/components/login/login.css";
import { openEmailLink } from "@/mocks/auth";

// The token is in this address. "same-origin" keeps it from other sites, and still sends the Origin the form needs.
export const metadata: Metadata = { title: "Your new email | Readyline", robots: { index: false }, referrer: "same-origin" };
export const instant = false;

const DONE = {
  changed: { title: "Your email is changed.", line: "Log in with your new address from now on. The old one no longer works." },
  taken: { title: "This address already has an account.", line: "Nothing has changed. Choose another address on your Account page." },
  expired: { title: "This link no longer works.", line: "It works once, for 1 hour. Ask for a new one on your Account page." },
};
const isDone = (value: unknown): value is keyof typeof DONE => typeof value === "string" && Object.hasOwn(DONE, value);

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="login-page">
    <AppTopBar backHref="/" backLabel="Home" context="Your new email" contextNarrow="New email" />
    <div className="login-main">
      <div className="login-card">
        <h1 className="login-title">{title}</h1>
        {children}
      </div>
    </div>
  </main>
);

/** The link that was sent to a new address (Account, screen 23). It asks first: opening it alone changes nothing. */
export default async function Page({ searchParams }: PageProps<"/auth/new-email">) {
  const { token, done } = await searchParams;
  await connection(); // the clock decides whether the link still works
  const email = typeof token === "string" ? openEmailLink(token) : null;
  if (email && typeof token === "string") {
    return (
      <Card title="Use this email?">
        <p className="login-line">
          You&apos;ll log in to Readyline with <strong className="login-who">{email}</strong> from now on.
        </p>
        <ContinueForm token={token} action="/api/auth/new-email" label="Use this email" />
        <p className="login-line">Didn&apos;t ask for this? Close this page. Nothing happens until you press the button.</p>
      </Card>
    );
  }
  const { title, line } = DONE[isDone(done) ? done : "expired"];
  return (
    <Card title={title}>
      <p className="login-line">{line}</p>
      <Link href="/account" prefetch={false} className="login-send">
        Go to my account
      </Link>
    </Card>
  );
}
