import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { ContinueForm } from "@/components/login/ContinueForm";
import "@/components/login/login.css";
import { loginPath } from "@/lib/nextPath";
import { openEmailLink } from "@/mocks/auth";

// The token is in this address. "same-origin" keeps it from other sites, and still sends the Origin the form needs.
export const metadata: Metadata = { title: "Your new email | Readyline", robots: { index: false }, referrer: "same-origin" };
export const instant = false;

const DONE = {
  changed: { title: "Your email is changed.", line: "You're logged out on every device. Log in with your new address. The old one no longer works." },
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
  const link = typeof token === "string" ? openEmailLink(token) : null;
  if (link && typeof token === "string") {
    return (
      <Card title="Use this email?">
        <p className="login-line">
          The account <strong className="login-who">{link.current}</strong> will log in with <strong className="login-who">{link.email}</strong> from now on.
        </p>
        <p className="login-line">This logs you out on every device.</p>
        <ContinueForm token={token} action="/api/auth/new-email" label="Use this email" />
        <p className="login-line">Didn&apos;t ask for this? Close this page. Nothing happens until you press the button.</p>
      </Card>
    );
  }
  const result = isDone(done) ? done : "expired";
  const { title, line } = DONE[result];
  return (
    <Card title={title}>
      <p className="login-line">{line}</p>
      <Link href={result === "changed" ? loginPath("/account") : "/account"} prefetch={false} className="login-send">
        {result === "changed" ? "Log in" : "Go to my account"}
      </Link>
    </Card>
  );
}
