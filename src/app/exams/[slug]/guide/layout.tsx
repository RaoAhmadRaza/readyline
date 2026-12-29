import { CONTENT_ID } from "@/components/app-menu/items";
import { GuideMenu } from "@/components/app-menu/GuideMenu";
import { SIGNED_IN_COOKIE } from "@/config/cookies";

export const ensureStatic = "navigation";
export const instant = false;

/** Right after the menu's place: keeps the bar's height for signed-in learners before the first paint, so nothing jumps. */
const reserveScript = `(function(e){if(document.cookie.split("; ").indexOf("${SIGNED_IN_COOKIE}=1")>-1)e.setAttribute("data-in","")})(document.currentScript.previousElementSibling)`;

/** Prebuilt for everyone. A guest's page is the same as without this layout. */
export default function Layout({ children }: LayoutProps<"/exams/[slug]/guide">) {
  return (
    <>
      <GuideMenu />
      <script dangerouslySetInnerHTML={{ __html: reserveScript }} />
      <div id={CONTENT_ID} tabIndex={-1} className="menu-content">
        {children}
      </div>
      <div className="menu-space" />
    </>
  );
}
