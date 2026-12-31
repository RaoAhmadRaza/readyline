"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ChangeDate, ChangeDays } from "@/components/plan-change/PlanDialog";
import { sendJson } from "@/components/app-dialog/useSending";
import { EXTRA_TIMES } from "./logic";
import { Choice } from "./Choice";
import { Row, RowButton } from "./Row";
import { SaveNote } from "./SaveNote";
import type { AccountView } from "./types";
import { useRowSave, useSavedNote } from "./useRowSave";
import { ZoneDialog } from "./ZoneDialog";

type Plan = NonNullable<AccountView["plan"]>;
const EXTRA_OPTIONS = EXTRA_TIMES.map((value) => ({ value, label: value === 0 ? "None" : `+${value}%` }));

function PlanRows({ exam, today, sample, plan }: Pick<AccountView, "exam" | "today" | "sample"> & { plan: Plan }) {
  const of = { exam: exam.slug, sample };
  const router = useRouter();
  const [open, setOpen] = useState<"date" | "days" | "zone" | null>(null);
  const dateNote = useSavedNote();
  const daysNote = useSavedNote();
  const zone = useRowSave(plan.timeZone, (timeZone) => sendJson("PUT", "/api/account/plan", { ...of, timeZone }));
  const close = () => setOpen(null);
  const saved = (note: typeof dateNote) => () => {
    close();
    note.show("saved");
    router.refresh();
  };
  return (
    <>
      <Row name="Exam date" hint={plan.dateNote} action={<><SaveNote status={dateNote.status} /><RowButton label="Change" what="exam date" onClick={() => setOpen("date")} /></>}>
        {plan.date}
      </Row>
      <Row
        name="Study days"
        hint={plan.isOver && "This exam date has passed. Change it first."}
        action={<><SaveNote status={daysNote.status} />{!plan.isOver && <RowButton label="Change" what="study days" onClick={() => setOpen("days")} />}</>}
      >
        {plan.studyDays}
      </Row>
      <Row
        name="Time zone"
        hint={zone.status === "failed" && <SaveNote status="failed" onRetry={zone.retry} />}
        action={<><SaveNote status={zone.status === "saved" ? "saved" : null} /><RowButton label="Change" what="time zone" onClick={() => setOpen("zone")} /></>}
      >
        {zone.value}
      </Row>
      <ChangeDate of={of} start={{ examDate: plan.examDate, today }} isOpen={open === "date"} onClose={close} onSaved={saved(dateNote)} />
      <ChangeDays of={of} start={plan.minutes} isOpen={open === "days"} onClose={close} onSaved={saved(daysNote)} />
      <ZoneDialog value={zone.value} isOpen={open === "zone"} onClose={close} onChoose={zone.save} />
    </>
  );
}

/** The exam, its plan's date and days, and extra time in mocks. */
export function MyExam({ view }: { view: AccountView }) {
  const { exam, plan, settings, sample } = view;
  return (
    <dl>
      <Row name="Exam">{exam.name}</Row>
      {plan ? (
        <PlanRows exam={exam} today={view.today} sample={sample} plan={plan} />
      ) : (
        <Row
          name="Plan"
          action={
            <Link href={`/start?exam=${exam.slug}`} prefetch={false} className="account-link">
              Set up my plan
            </Link>
          }
        >
          You don&apos;t have a plan yet.
        </Row>
      )}
      <Choice
        of={{ exam: exam.slug, sample }}
        name="Extra time in mocks"
        setting="extraTime"
        start={settings.extraTime}
        options={EXTRA_OPTIONS}
        hint="Turn this on if you have extra time in the real exam."
      />
    </dl>
  );
}
