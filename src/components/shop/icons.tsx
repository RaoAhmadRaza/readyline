import type { Product } from "@/data/products";

type Name = Product["inside"][number]["icon"];

const PATHS: Record<Name, string[]> = {
  layers: ["M12 3 3 7.500l9 4.500 9-4.500z", "m3 12 9 4.500 9-4.500", "m3 16.500 9 4.500 9-4.500"],
  doc: ["M14 3H6.500A1.500 1.500 0 0 0 5 4.500v15A1.500 1.500 0 0 0 6.500 21h11a1.500 1.500 0 0 0 1.500-1.500V8z", "M14 3v5h5", "M9 13h6", "M9 17h4"],
  book: ["M12 6.500C10 5 7 4.500 3 4.500v13.500c4 0 7 .5 9 2 2-1.500 5-2 9-2V4.500c-4 0-7 .5-9 2z", "M12 6.500V20"],
  check: ["M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z", "m8 12.500 2.700 2.700L16 9.500"],
  code: ["m7 7-5 5 5 5", "m17 7 5 5-5 5", "m13.500 5-3 14"],
  chat: ["M5 4.500h14A2.500 2.500 0 0 1 21.500 7v7.500A2.500 2.500 0 0 1 19 17h-7.500L7 21v-4H5a2.500 2.500 0 0 1-2.500-2.500V7A2.500 2.500 0 0 1 5 4.500z", "M8 10.800v.1", "M12 10.800v.1", "M16 10.800v.1"],
  cal: ["M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M3 10h18", "M8 2.500V7", "M16 2.500V7"],
};

/** One line set for the whole shop: 24px grid, 1.75px round strokes. */
export const InsideIcon = ({ name }: { name: Name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {PATHS[name].map((d) => (
      <path key={d} data-stroke d={d} />
    ))}
  </svg>
);

/** Sits beside a word that already says it, so it stays out of the reading order. */
export const Tick = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path pathLength="1" d="m4 13 5.500 5.500L20 6" />
  </svg>
);

export const Arrow = ({ isBack }: { isBack?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" style={isBack ? { rotate: "180deg" } : undefined}>
    <path d="M4 12h16M13.500 5.500 20 12l-6.500 6.500" />
  </svg>
);
