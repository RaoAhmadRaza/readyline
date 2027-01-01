import "@/components/look/look.css";
import { CONTENT_ID } from "@/components/app-menu/items";
import { GuideMenu } from "@/components/app-menu/GuideMenu";
import { InlineScript } from "@/components/exam/InlineScript";
import { LOOK_KEY } from "@/components/look/lookSettings";
import { SiteShell } from "@/components/site-shell/SiteShell";
import { SIGNED_IN_COOKIE } from "@/config/cookies";

export const ensureStatic = "navigation";
export const instant = false;

/**
 * Right after the menu's place and the look's mark, for signed-in learners before the first paint, so nothing jumps: keeps
 * the bar's height, and shows the text size and movement this device last saw. /api/me then brings the saved choice.
 */
const reserveScript =
  `(function(m){if(document.cookie.split("; ").indexOf("${SIGNED_IN_COOKIE}=1")<0)return;m.previousElementSibling.setAttribute("data-in","");` +
  `try{var l=JSON.parse(localStorage.getItem("${LOOK_KEY}"));if(l){m.dataset.look=l.textSize;m.dataset.still=l.lessMovement}}catch(e){}})(document.currentScript.previousElementSibling)`;

/** Prebuilt for everyone. A guest gets the site header and footer, a learner the signed-in menu in their place. */
export default async function Layout({ children, params }: LayoutProps<"/exams/[slug]/guide">) {
  const { slug } = await params;
  const menu = (
    <>
      <GuideMenu />
      <span hidden data-look="normal" data-still="false" suppressHydrationWarning />
      <InlineScript code={reserveScript} />
    </>
  );
  return (
    <SiteShell startHref={`/exams/${slug}/check`} before={menu}>
      <div id={CONTENT_ID} tabIndex={-1} className="menu-content">
        {children}
      </div>
      <div className="menu-space" />
    </SiteShell>
  );
}
