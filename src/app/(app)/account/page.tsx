import type { Metadata } from "next";
import { LOG_OUT_URL } from "@/components/app-menu/logOut";
import { requireAccount } from "@/mocks/learner";
import { Placeholder } from "../Placeholder";

export const metadata: Metadata = { title: "Your account | Readyline", robots: { index: false } };
export const instant = false;

/** Placeholder until screen 23. The form logs out without JavaScript too. */
export default async function Page() {
  const { email } = await requireAccount();
  return (
    <Placeholder title="Your account">
      <p className="break-words">You&apos;re logged in as {email}. This page is still to be built.</p>
      <form method="post" action={LOG_OUT_URL} className="mt-8">
        <button type="submit" className="min-h-12 cursor-pointer rounded-full border-2 border-navy bg-white px-6 text-[17px] font-semibold text-navy">
          Log out
        </button>
      </form>
    </Placeholder>
  );
}
