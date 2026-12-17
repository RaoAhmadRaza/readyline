const HINTS = [
  { keys: "← → ↑ ↓", action: "move" },
  { keys: "Enter", action: "open" },
  { keys: "F", action: "flag" },
];

/** Hidden on touch screens, which have no keys to press. */
export const KeyHints = () => (
  <ul aria-label="Keys for the question grid" className="mock-hints">
    {HINTS.map(({ keys, action }) => (
      <li key={keys} data-pop>
        <b>{keys}</b> {action}
      </li>
    ))}
  </ul>
);
