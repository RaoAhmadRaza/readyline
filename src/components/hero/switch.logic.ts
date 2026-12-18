export type SwitchConfig = {
  plan: "layers" | "frames";
  /** Base image width divided by height. */
  baseAspect: number;
  /** width: % of base width. aspect: lever image width / height. origin: pivot point inside the lever image, in %. */
  lever: { width: number; aspect: number; originX: number; originY: number };
  leverPivot: { x: number; y: number };
  /** Radii of the opening the lever goes into: rx in % of base width, ry in % of base height. */
  hole: { rx: number; ry: number };
  leverAngle: { notYet: number; ready: number };
  lamps: Record<"notYet" | "ready", { x: number; y: number; size: number }>;
  lcd: { x: number; y: number; w: number; h: number; rotate: number; skewX: number; fontSize: number };
};

export const REFUSE_AT = 0.55;
export const ATTEMPT_TO = 0.7;
/** Letting go of a READY lever at or below this point counts as trying to switch it back. */
export const REFUSE_BACK_AT = 0.5;

type LeverAngle = SwitchConfig["leverAngle"];

/** 0 = NOT YET, 1 = READY. */
export const leverProgress = (rotation: number, { notYet, ready }: LeverAngle) =>
  Math.min(1, Math.max(0, (rotation - notYet) / (ready - notYet)));

export const leverRotation = (progress: number, { notYet, ready }: LeverAngle) =>
  notYet + progress * (ready - notYet);

/** The same point in the travel that is left between where the lever rests and READY. */
export const pastRest = (position: number, share: number) => position + (1 - position) * share;

/**
 * Clip path that hides the lever behind the front lip of its hole: everything above the pivot
 * shows, and below it only what falls inside the opening.
 */
export const leverClip = ({ leverPivot: { x, y }, hole: { rx, ry } }: Pick<SwitchConfig, "leverPivot" | "hole">) => {
  const steps = 16;
  const lip = Array.from({ length: steps + 1 }, (_, i) => {
    const turn = (Math.PI * i) / steps;
    return `${(x + rx * Math.cos(turn)).toFixed(2)}% ${(y + ry * Math.sin(turn)).toFixed(2)}%`;
  });
  return `polygon(-50% -100%, 150% -100%, 150% ${y}%, ${lip.join(", ")}, -50% ${y}%)`;
};

/**
 * Opacity of each Plan B frame at a lever position. Between two frames, one is always
 * fully opaque, so the switch body never turns see-through while the lever crossfades.
 */
export const frameOpacities = (progress: number, count = 5) =>
  Array.from({ length: count }, (_, i) =>
    Math.max(0, Math.min(1, 2 - 2 * Math.abs(progress * (count - 1) - i))),
  );

export const formatTimer = (totalSeconds: number) =>
  [Math.floor(totalSeconds / 3600), Math.floor(totalSeconds / 60) % 60, totalSeconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

export const serializeConfig = (config: SwitchConfig) =>
  `export const switchConfig: SwitchConfig = ${JSON.stringify(config, null, 2)};`;
