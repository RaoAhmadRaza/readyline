import { AccountMenu } from "./AccountMenu";
import { Wordmark, type BarProps } from "./DesktopBar";

export const PhoneTop = ({ learner, exam, onExam }: BarProps) => (
  <header className="menu-phone-top">
    <Wordmark />
    <AccountMenu {...learner} exam={exam} onExam={onExam} />
  </header>
);
