type Token = [text: string, color?: string];
const KEYWORD = "text-chartreuse";
const STRING = "text-cyan";

const LINES: { indent: number; tokens: Token[] }[] = [
  { indent: 0, tokens: [["server.append", KEYWORD], ["("], ["'Show'", STRING], [","]] },
  { indent: 0, tokens: [["function", KEYWORD], [" (req, res, next) {"]] },
  { indent: 2, tokens: [["var", KEYWORD], [" viewData ="]] },
  { indent: 4, tokens: [["res.getViewData();"]] },
  { indent: 2, tokens: [["next", KEYWORD], ["();"]] },
  { indent: 0, tokens: [["});"]] },
];

export const CodeCard = () => (
  <div className="card card-code bg-navy text-white">
    {LINES.map(({ indent, tokens }, i) => (
      <div key={i} data-code-line className="code-line" style={{ paddingLeft: `${indent}ch` }}>
        {tokens.map(([text, color], j) => (
          <span key={j} data-token={text} className={color}>
            {text}
          </span>
        ))}
        {i === LINES.length - 1 && <span data-caret className="code-caret" />}
      </div>
    ))}
  </div>
);

export const ScenarioCard = () => (
  <div className="card card-code bg-navy text-white">
    <span className="font-mono text-[17px] text-pale-blue">SCENARIO</span>
    <span className="mt-6 block h-3 w-[86%] rounded-full bg-white/85" />
    <span className="mt-4 block h-3 w-[70%] rounded-full bg-white/85" />
    <span className="mt-4 block h-3 w-[46%] rounded-full bg-white/85" />
  </div>
);
