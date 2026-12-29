import type { MenuLearner } from "@/mocks/learner";

let last: MenuLearner | null = null;

/** What the menu showed last, so it doesn't start empty when a learner opens the guide. Browser only: write it in effects. */
export const lastLearner = {
  get: () => last,
  set: (learner: MenuLearner | null) => {
    last = learner;
  },
};
