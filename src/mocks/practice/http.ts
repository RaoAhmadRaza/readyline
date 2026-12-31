// What the practice routes share. Every answer is private to one learner.
import "server-only";
import { currentAccount } from "@/mocks/learner";
import { getSet } from "./store";

export { badRequest, jsonBody, reply } from "@/mocks/mock-exam/http";
import { reply } from "@/mocks/mock-exam/http";

/** The signed-in learner's set. Null when signed out, too. */
export async function ownSet(id: string) {
  const account = await currentAccount();
  const set = account && getSet(id, account.id);
  return set ? { set, accountId: account.id } : null;
}

/** The same answer for a set that doesn't exist and one that isn't this learner's. */
export const notFound = () => reply({ error: "Unknown practice set." }, 404);
