"use client";

import { Menu } from "@base-ui/react/menu";
import type { MenuLearner } from "@/mocks/learner";
import { ChevronIcon, TickIcon } from "./icons";

export type ExamChoice = { exams: MenuLearner["exams"]; exam: string; onExam: (slug: string) => void };

/** From a 44 px button in the 64 px bar to 8 px below the bar. */
export const MENU_OFFSET = 18;

/** One row per exam, the current one ticked. Also shown in the account menu, where the bar has no room for the name. */
export const ExamRows = ({ exams, exam, onExam }: ExamChoice) => (
  <Menu.RadioGroup value={exam} onValueChange={onExam} aria-label="Exam">
    {exams.map(({ slug, shortName }) => (
      <Menu.RadioItem key={slug} value={slug} label={shortName} closeOnClick className="menu-row">
        {shortName}
        <Menu.RadioItemIndicator className="menu-row-tick">
          <TickIcon />
        </Menu.RadioItemIndicator>
      </Menu.RadioItem>
    ))}
  </Menu.RadioGroup>
);

/** The exam's name; with two exams, a menu to switch. */
export function ExamMenu(choice: ExamChoice) {
  const { exams, exam } = choice;
  const name = exams.find(({ slug }) => slug === exam)?.shortName ?? "";
  if (exams.length < 2) return <p className="menu-exam">{name}</p>;
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="menu-exam menu-exam-button" aria-label={`Exam: ${name}`}>
        {name}
        <ChevronIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={MENU_OFFSET} align="end" className="menu-positioner">
          <Menu.Popup className="menu-popup menu-popup-exam">
            <ExamRows {...choice} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
