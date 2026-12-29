import Link from "next/link";
import type { MenuLearner } from "@/mocks/learner";
import { AccountMenu } from "./AccountMenu";
import { ExamMenu } from "./ExamMenu";
import { MenuLinks } from "./MenuLinks";

export type BarProps = { learner: MenuLearner; exam: string; onExam: (slug: string) => void };

export const Wordmark = () => (
  <Link href="/home" prefetch={false} className="menu-wordmark" aria-label="Readyline, your home">
    Readyline
  </Link>
);

export const DesktopBar = ({ learner, exam, onExam }: BarProps) => (
  <header className="menu-bar">
    <div className="menu-bar-inner">
      <Wordmark />
      <MenuLinks look="bar" exam={exam} reviewsDue={learner.reviewsDue} />
      <div className="menu-bar-end">
        <ExamMenu exams={learner.exams} exam={exam} onExam={onExam} />
        <AccountMenu {...learner} exam={exam} onExam={onExam} />
      </div>
    </div>
  </header>
);
