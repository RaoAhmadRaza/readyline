import { headerLine, type HomeFacts } from "./logic";

export function HeaderLine({ facts }: { facts: HomeFacts }) {
  const line = headerLine(facts);
  if (!line) return null;
  return (
    <p className="hs-date">
      <span>{line.date}</span>
      {line.rest && (
        <>
          <span className="hs-date-dot"> · </span>
          <span className="hs-date-rest">{line.rest}</span>
        </>
      )}
    </p>
  );
}
