// Which guide topic each mock question belongs to. Server only: a topic would tell the learner what a question tests, so
// nothing here is sent before the mock is finished.
import "server-only";
import { guideFor } from "@/components/guide/load";
import { SAMPLE } from "./bank";

/** Question number → topic id in content/guide. No entry: the guide has no topic for it yet. */
export const TOPIC_IDS: Record<string, Record<number, string>> = {
  [SAMPLE.exam]: {
    1: "isml-templates",
    3: "controllers-and-routes",
    4: "controllers-and-routes",
    6: "forms-and-validation",
    10: "isml-templates",
    14: "isml-templates",
    16: "caching-in-controllers",
    19: "controllers-and-routes",
    20: "controllers-and-routes",
    22: "controllers-and-routes",
    26: "controllers-and-routes",
    27: "controllers-and-routes",
    29: "hooks-and-extension-points",
    31: "caching-in-controllers",
    36: "service-framework",
    39: "service-framework",
    40: "jobs-and-scheduled-scripts",
    41: "jobs-and-scheduled-scripts",
    43: "page-designer-components",
    45: "caching-in-controllers",
    48: "isml-templates",
    50: "isml-templates",
    52: "models-and-decorators",
    53: "forms-and-validation",
    55: "ocapi-and-scapi",
    58: "ocapi-and-scapi",
    59: "code-versions",
  },
};

/** `place`: its position in the guide. */
export type Topic = { id: string; title: string; section: string; place: number };

const topicsOf = (exam: string): Topic[] =>
  (guideFor(exam)?.sections ?? []).flatMap(({ title: section, topics }) => topics.map(({ id, title }) => ({ id, title, section }))).map((topic, place) => ({ ...topic, place }));

/** The topic of one question, or null. */
export function topicFor(exam: string, n: number): Topic | null {
  const id = TOPIC_IDS[exam]?.[n];
  return topicsOf(exam).find((topic) => topic.id === id) ?? null;
}
