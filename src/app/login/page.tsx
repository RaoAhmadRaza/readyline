import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { InlineScript } from "@/components/exam/InlineScript";
import { LoginCard } from "@/components/login/LoginCard";
import { savedScript } from "@/components/login/savedScript";
import { examPages } from "@/data/exams/pages";
import { nextPath } from "@/lib/nextPath";
import { currentAccount } from "@/mocks/learner";

export const metadata: Metadata = { title: "Log in | Readyline", robots: { index: false } };

/** The session decides what to send, so nothing goes out before it is read. */
export const instant = false;

const EXAMS = examPages.map(({ slug }) => slug);

export default async function Page({ searchParams }: PageProps<"/login">) {
  const next = nextPath((await searchParams).next);
  if (await currentAccount()) redirect(next ?? "/home");
  return (
    <main className="login-page">
      <AppTopBar backHref="/" backLabel="Home" context="Log in" contextNarrow="Log in" />
      <div className="login-main">
        <LoginCard next={next} exams={EXAMS} />
        <InlineScript code={savedScript(EXAMS)} />
      </div>
    </main>
  );
}
