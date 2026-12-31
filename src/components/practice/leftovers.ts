import { postAnswer, saveProgress } from "./api";
import { isEmpty, isRefused } from "./progress";
import { readCopy, writeCopy } from "./storage";

/** What this device still had to send, sent now: the server's copy is then complete. What can't go now stays here. */
export async function sendLeftovers(set: string) {
  const { check, unsent } = readCopy(set);
  if (check) {
    try {
      await postAnswer(set, check);
      writeCopy(set, { check: undefined });
    } catch (error) {
      if (isRefused(error)) writeCopy(set, { check: undefined });
    }
  }
  if (!isEmpty(unsent)) {
    try {
      await saveProgress(set, unsent);
      writeCopy(set, { unsent: {} });
    } catch (error) {
      if (isRefused(error)) writeCopy(set, { unsent: {} });
    }
  }
}
