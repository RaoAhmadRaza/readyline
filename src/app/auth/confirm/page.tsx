import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { ContinueForm } from "@/components/login/ContinueForm";
import "@/components/login/login.css";
import { openSignInLink } from "@/mocks/auth";

// The token is in this address. "same-origin" keeps it from other sites, and still sends the Origin the form needs.
export const metadata: Metadata = { title: "Log in | Readyline", robots: { index: false }, referrer: "same-origin" };
export const instant = false;

/**
 * A sign-in link opened in another browser than it was asked for in. Asks first, so a mail scanner can't use the link up
 * and nobody lands in someone else's account by surprise: hence the whole address, not a masked one.
 */
export default async function Page({ searchParams }: PageProps<"/auth/confirm">) {
  const { token } = await searchParams;
  await connection(); // the clock decides whether the link still works
  const link = typeof token === "string" ? openSignInLink(token) : null;
  if (!link || typeof token !== "string") redirect("/auth/link-expired");
  return (
    <main className="login-page">
      <AppTopBar backHref="/" backLabel="Home" context="Log in" contextNarrow="Log in" />
      <div className="login-main">
        <div className="login-card">
          <h1 className="login-title">Is this you?</h1>
          <p className="login-line">
            This link logs in <strong className="login-who">{link.email}</strong>. Someone asked for it in a different browser or
            app, so please check the address.
          </p>
          <ContinueForm token={token} />
          <p className="login-line">Not you? Close this page. Nothing happens until you press Continue.</p>
        </div>
      </div>
    </main>
  );
}
