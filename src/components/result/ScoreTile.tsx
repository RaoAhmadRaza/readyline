import { Lcd } from "@/components/hero/Lcd";

/** DSEG7 draws "!" as a blank digit the width of a number, so "6/10" keeps its place over the ghost "88/88". */
export const lcdScore = (n: number) => `${n === 10 ? "10" : `!${n}`}/10`;

/** Navy tile, mint digits. The digits are aria-hidden; the sentence and the hidden text carry the score. */
export const ScoreTile = ({ score }: { score: number }) => (
  <div className="result-tile">
    <div className="result-screen">
      <Lcd value={lcdScore(score)} />
    </div>
    <span className="sr-only">Score: {score} of 10</span>
  </div>
);

/** Writes the first two LCD digits directly; React keeps the final value (see Lcd). */
export function writeLcdScore(root: HTMLElement, n: number) {
  const [tens, units] = root.querySelectorAll<HTMLElement>(
    ".result-tile [data-lcd-ink] > span",
  );
  const [a, b] = lcdScore(n);
  if (tens) tens.textContent = a;
  if (units) units.textContent = b;
}
