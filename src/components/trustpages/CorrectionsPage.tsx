import { CORRECTIONS_SINCE } from "@/data/corrections";
import { CorrectionsList } from "./CorrectionsList";
import { corrections, EXAM_KEYS, examName, type ExamKey } from "./load";
import { correctionsPage, groupByMonth } from "./logic";
import { TrustPageLayout } from "./TrustPageLayout";

export function CorrectionsPage() {
  const initial = correctionsPage(corrections, { page: 1 });
  const exams = (Object.keys(EXAM_KEYS) as ExamKey[]).map((key) => ({ key, name: examName(EXAM_KEYS[key]) }));
  return (
    <TrustPageLayout
      eyebrow="Corrections"
      title="Corrections."
      summary="Every question we fixed, what was wrong and when."
      updated={initial.items[0]?.date ?? CORRECTIONS_SINCE}
      topics={groupByMonth(initial.items).map(({ id, title }) => ({ id, title }))}
    >
      <CorrectionsList initial={initial} exams={exams} />
    </TrustPageLayout>
  );
}
