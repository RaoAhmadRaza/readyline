import "@/components/app-menu/menu.css";
import { AppMenu } from "@/components/app-menu/AppMenu";
import { CONTENT_ID } from "@/components/app-menu/items";
import { Look } from "@/components/look/Look";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { currentExam, menuLearner, requireAccount } from "@/mocks/learner";

/** These pages belong to one learner: the server checks the session before it sends anything. */
export const instant = false;

/**
 * Every signed-in page with the menu lives in this folder, which adds nothing to its address. It gets the login check,
 * the menu and the offline bar here; pages never build or import them. A page with a slim bar goes outside: a practice
 * question and a mock in progress call requireAccount() themselves, checkout is open to guests. Each of those puts <Look />
 * first, for the text size and movement that the learner chose on the Account page.
 */
export default async function Layout({ children }: LayoutProps<"/">) {
  const learner = menuLearner(await requireAccount(), await currentExam());
  return (
    <>
      <Look />
      <div className="menu-slot" data-in="">
        <AppMenu learner={learner} />
      </div>
      <OfflineBar top={64} />
      <div id={CONTENT_ID} tabIndex={-1} className="menu-content">
        {children}
      </div>
      <div className="menu-space" />
    </>
  );
}
