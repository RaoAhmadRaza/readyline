import "./look.css";
import { settingsOf } from "@/mocks/account/settings";
import { currentAccount } from "@/mocks/learner";

/**
 * The learner's text size and "less movement" from the Account page. Put it in every signed-in page or layout that isn't
 * inside src/app/(app)/. It draws nothing: look.css looks for it, so the first paint already has the right size.
 */
export async function Look() {
  const account = await currentAccount();
  if (!account) return null;
  const { textSize, lessMovement } = settingsOf(account.id);
  return <span hidden data-look={textSize} data-still={String(lessMovement)} />;
}
