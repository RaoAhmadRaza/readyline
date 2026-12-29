import { CheckIcon } from "@/components/question/icons";
import type { RuleView } from "./logic";

const Status = ({ status }: Pick<RuleView, "status">) => (
  <span className="mock-result-status">
    {status === "met" && (
      <>
        <span className="mock-result-tick">
          <CheckIcon />
        </span>
        <span className="sr-only">Met</span>
      </>
    )}
    {status === "notYet" && <span className="mock-result-pill">Not yet</span>}
  </span>
);

export const RuleList = ({ rules }: { rules: RuleView[] }) => (
  <section className="mock-result-card" aria-labelledby="mock-result-rules">
    <h2 id="mock-result-rules" className="mock-result-heading">
      The four rules
    </h2>
    <ul className="mock-result-rules">
      {rules.map(({ key, name, proof, status }) => (
        <li key={key} className="mock-result-rule">
          <span className="mock-result-rule-name">{name}</span>
          <span className="sr-only">: </span>
          <span className="mock-result-proof">{proof}</span>
          <span className="sr-only">. </span>
          <Status status={status} />
        </li>
      ))}
    </ul>
  </section>
);
