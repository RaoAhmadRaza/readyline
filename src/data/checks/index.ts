import { checkItems, toPublic } from "@/mocks/check/bank";
import { agentforceSalesConsultantCheck } from "./agentforce-sales-consultant";
import { b2cCommerceDeveloperCheck } from "./b2c-commerce-developer";
import type { CheckBank, CheckQuestion } from "./types";

export const checkBanks: Record<string, CheckBank> = {
  "b2c-commerce-developer": b2cCommerceDeveloperCheck,
  "agentforce-sales-consultant": agentforceSalesConsultantCheck,
};

/** The questions the check itself serves (screen 4), without their answers. */
const served = (slug: string): CheckQuestion[] =>
  (["A", "B"] as const)
    .flatMap((version) => checkItems(slug, version) ?? [])
    .map((item) => ({ ...toPublic(item), section: item.sectionName, summary: item.text.replaceAll("`", ""), draft: item.draft ?? false }));

/**
 * Every check question of one exam, any version, by id.
 * ponytail: two draft banks met here (this folder's from screen 6, and the check's own). Keep the served one when the real questions arrive.
 */
export const checkQuestions = (slug: string): CheckQuestion[] => {
  const bank = checkBanks[slug];
  return bank ? [...bank.A, ...(bank.B ?? []), ...served(slug)] : [];
};
