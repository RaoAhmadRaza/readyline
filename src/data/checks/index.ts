import { agentforceSalesConsultantCheck } from "./agentforce-sales-consultant";
import { b2cCommerceDeveloperCheck } from "./b2c-commerce-developer";
import type { CheckBank, CheckQuestion } from "./types";

export const checkBanks: Record<string, CheckBank> = {
  "b2c-commerce-developer": b2cCommerceDeveloperCheck,
  "agentforce-sales-consultant": agentforceSalesConsultantCheck,
};

/** Every check question of one exam, any version, by id. */
export const checkQuestions = (slug: string): CheckQuestion[] => {
  const bank = checkBanks[slug];
  return bank ? [...bank.A, ...(bank.B ?? [])] : [];
};
