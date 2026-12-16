import type { SwitchConfig } from "./switch.logic";

/**
 * Every x, y, w, h and size is a percentage of the base image.
 * To realign after changing the images, open ?debug=switch and paste "Copy config" over this object.
 *
 * plan: "layers" = base + lever images (Plan A), "frames" = five full images (Plan B).
 */
export const switchConfig: SwitchConfig = {
  plan: "layers",
  baseAspect: 1.7995,
  lever: { width: 8.1, aspect: 0.3155, originX: 50.2, originY: 90 },
  leverPivot: { x: 50.07, y: 25.45 },
  hole: { rx: 3.8, ry: 4.4 },
  leverAngle: { notYet: -30, ready: 30 },
  lamps: {
    notYet: { x: 23.86, y: 31.88, size: 7.43 },
    ready: { x: 76.71, y: 31.88, size: 7.43 },
  },
  lcd: { x: 50, y: 69.5, w: 36.3, h: 23.2, rotate: 0, skewX: -5, fontSize: 7.8 },
};
