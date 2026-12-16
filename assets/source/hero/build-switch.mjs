// Cuts the switch renders out of their flat grey background and writes the web versions.
// Run from the project root: node assets/source/hero/build-switch.mjs
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const SRC = "assets/source/hero";
const OUT = "public/assets/hero";
const TOLERANCE = 9; // the background varies by about ±3 per channel
const PADDING = 0.02;

// Pixel positions in the original renders.
const HOLE = { x: 768, y: 323, rx: 47, ry: 31, scale: 1.3 }; // widened so the shaft fits through it
const LENS = { width: 160, height: 120 }; // area around each lamp
// Dark edge of the glass to its hot core.
const LAMPS = [
  { name: "lamp-notyet", x: 401, y: 373, ramp: ["#8a1200", "#f0300a", "#ff6a24", "#ffc27a", "#fff6df"] },
  { name: "lamp-ready", x: 1141, y: 373, ramp: ["#0f5200", "#25a812", "#6be526", "#d0ff86", "#fbffe8"] },
];
const LEVER_CUT = { from: 800, to: 960 }; // the shaft darkens as it enters the hole, then ends

const load = async (input) => {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

/** 1 where a pixel belongs to the object: everything the border-connected background does not reach. */
const findObject = ({ data, width, height }) => {
  const mask = new Uint8Array(width * height).fill(1);
  const background = [0, 1, 2].map((c) => data[(width * 4 + 4) * 3 + c]);
  const isBackground = (i) => [0, 1, 2].every((c) => Math.abs(data[i * 3 + c] - background[c]) <= TOLERANCE);
  const queue = [];
  const visit = (i) => {
    if (mask[i] && isBackground(i)) {
      mask[i] = 0;
      queue.push(i);
    }
  };
  for (let x = 0; x < width; x++) [x, (height - 1) * width + x].forEach(visit);
  for (let y = 0; y < height; y++) [y * width, y * width + width - 1].forEach(visit);
  while (queue.length) {
    const i = queue.pop();
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < width * (height - 1)) visit(i + width);
  }
  return mask;
};

const median = (values, reach) =>
  values.map((_, i) => values.slice(Math.max(0, i - reach), i + reach + 1).sort((a, b) => a - b)[Math.min(i, reach, values.length - 1 - i)] ?? values[i]);

/** The casing is as pale as the background, which leaves notches in its outline. Straighten the top and sides. */
const straighten = (mask, { width, height }, reach = 70) => {
  const at = (x, y) => mask[y * width + x];
  const span = (length, isInside) => {
    const all = Array.from({ length }, (_, i) => i);
    const first = all.find(isInside);
    return { first, last: all.findLast(isInside) };
  };
  const columns = Array.from({ length: width }, (_, x) => span(height, (y) => at(x, y)).first);
  const rows = Array.from({ length: height }, (_, y) => span(width, (x) => at(x, y)));
  const fill = (edge) => {
    const start = edge.findIndex((v) => v !== undefined);
    const end = edge.findLastIndex((v) => v !== undefined);
    const smoothed = median(edge.slice(start, end + 1).map((v) => v ?? 0), reach);
    return (i) => (i < start || i > end ? undefined : smoothed[i - start]);
  };
  const top = fill(columns);
  const left = fill(rows.map((row) => row.first));
  const right = fill(rows.map((row) => row.last));
  const corner = height * 0.73; // below this the outline turns in toward the rubber feet
  return mask.map((value, i) => {
    const x = i % width;
    const y = (i - x) / width;
    if (y > corner) return value;
    return y >= (top(x) ?? Infinity) && x >= (left(y) ?? Infinity) && x <= (right(y) ?? -1) ? 1 : 0;
  });
};

/** Rounds off the small steps that are left. */
const smooth = async (mask, { width, height }) => {
  const blurred = await sharp(Buffer.from(mask.map((v) => v * 255)), { raw: { width, height, channels: 1 } })
    .blur(8)
    .extractChannel(0)
    .raw()
    .toBuffer();
  return Uint8Array.from(blurred, (v) => (v > 127 ? 1 : 0));
};

/** The lever has no gaps, so each row is solid between its outer edges. Stops knurl shadows becoming holes. */
const fillRows = (mask, { width, height }) => {
  const filled = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    const row = mask.subarray(y * width, (y + 1) * width);
    const first = row.indexOf(1);
    if (first >= 0) filled.fill(1, y * width + first, y * width + row.lastIndexOf(1) + 1);
  }
  return filled;
};

const erode = (mask, { width }) =>
  mask.map((value, i) => (value && mask[i - 1] && mask[i + 1] && mask[i - width] && mask[i + width] ? 1 : 0));

/** Soft alpha, plus edge colours taken from just inside the object so no grey fringe remains. */
const cutOut = async (image, mask) => {
  const { data, width, height } = image;
  const solid = erode(erode(mask, image), image);
  const alpha = await sharp(Buffer.from(erode(mask, image).map((v) => v * 255)), { raw: { width, height, channels: 1 } })
    .blur(0.7)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const rgba = Buffer.alloc(width * height * 4);
  const offsets = [];
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) offsets.push([dx * dx + dy * dy, dy * width + dx]);
  offsets.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < width * height; i++) {
    if (!alpha[i]) continue;
    const nearest = solid[i] ? i : i + (offsets.find(([, step]) => solid[i + step])?.[1] ?? 0);
    data.copy(rgba, i * 4, nearest * 3, nearest * 3 + 3);
    rgba[i * 4 + 3] = alpha[i];
  }
  return { rgba, width, height };
};

const boundsOf = (mask, { width, height }) => {
  let [left, top, right, bottom] = [width, height, 0, 0];
  mask.forEach((value, i) => {
    if (!value) return;
    const x = i % width;
    const y = (i - x) / width;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  });
  const pad = Math.round((right - left) * PADDING);
  return { left: left - pad, top: top - pad, width: right - left + 1 + pad * 2, height: bottom - top + 1 + pad * 2 };
};

const widenHole = async (file) => {
  const { x, y, rx, ry, scale } = HOLE;
  const size = { width: Math.round(rx * 2 * scale), height: Math.round(ry * 2 * scale) };
  const feather = Buffer.from(
    `<svg width="${size.width}" height="${size.height}"><defs><radialGradient id="g"><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill="url(#g)"/></svg>`,
  );
  const patch = await sharp(file)
    .extract({ left: x - rx, top: y - ry, width: rx * 2, height: ry * 2 })
    .resize({ ...size, fit: "fill", kernel: "lanczos3" })
    .ensureAlpha()
    .composite([{ input: feather, blend: "dest-in" }])
    .png()
    .toBuffer();
  return sharp(file)
    .composite([{ input: patch, left: Math.round(x - size.width / 2), top: Math.round(y - size.height / 2) }])
    .png()
    .toBuffer();
};

const mix = (a, b, t) => a + (b - a) * t;
const ramped = (colors, t) => {
  const at = Math.min(Math.max(t, 0), 1) * (colors.length - 1);
  const i = Math.min(Math.floor(at), colors.length - 2);
  return [1, 3, 5].map((c) => mix(parseInt(colors[i].slice(c, c + 2), 16), parseInt(colors[i + 1].slice(c, c + 2), 16), at - i));
};

/** The same lens with its light on: recoloured from the real glass, so ridges and highlights stay. */
const lightLamp = async ({ name, x, y, ramp }) => {
  const { width, height } = LENS;
  const { data } = await sharp(`${SRC}/switch-base.png`)
    .removeAlpha()
    .extract({ left: x - width / 2, top: y - height / 2, width, height })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const rgb = [...data.subarray(i * 3, i * 3 + 3)];
    const [high, low] = [Math.max(...rgb), Math.min(...rgb)];
    const dx = ((i % width) - width / 2) / 51;
    const dy = (Math.floor(i / width) - height / 2) / 37;
    const reach = Math.hypot(dx, dy);
    // Coloured pixels are glass. The white highlight is not, so the middle counts as glass too.
    const glass = Math.min(Math.max(((high - low) / Math.max(high, 1) - 0.18) / 0.25, reach < 0.75 ? 1 : 0, 0), 1) * (reach < 1.12 ? 1 : 0);
    const core = Math.exp(-((dx * dx) / 0.3 + (dy + 0.05) ** 2 / 0.26));
    ramped(ramp, 0.12 + (high / 255) * 0.5 + core * 0.55).forEach((value, c) => (rgba[i * 4 + c] = value));
    rgba[i * 4 + 3] = glass * 255;
  }
  const alpha = await sharp(rgba, { raw: { width, height, channels: 4 } }).extractChannel(3).median(5).blur(0.8).raw().toBuffer();
  alpha.forEach((value, i) => (rgba[i * 4 + 3] = value));
  await sharp(rgba, { raw: { width, height, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/${name}.webp`);
};

const save = async ({ rgba, width, height }, box, name) => {
  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .extract(box)
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(`${OUT}/${name}.webp`);
  console.log(name, box, "aspect", (box.width / box.height).toFixed(3));
};

await mkdir(OUT, { recursive: true });

const base = await load(await widenHole(`${SRC}/switch-base.png`));
const baseMask = await smooth(straighten(findObject(base), base), base);
await save(await cutOut(base, baseMask), boundsOf(baseMask, base), "switch-base");

await Promise.all(LAMPS.map(lightLamp));

const lever = await load(`${SRC}/switch-lever.png`);
const leverMask = fillRows(findObject(lever), lever);
const leverCut = await cutOut(lever, leverMask);
for (let y = LEVER_CUT.from; y < LEVER_CUT.to; y++) {
  const light = 1 - 0.75 * ((y - LEVER_CUT.from) / (LEVER_CUT.to - LEVER_CUT.from));
  for (let x = 0; x < lever.width; x++) for (let c = 0; c < 3; c++) leverCut.rgba[(y * lever.width + x) * 4 + c] *= light;
}
const leverBox = boundsOf(leverMask, lever);
await save(leverCut, { ...leverBox, height: LEVER_CUT.to - leverBox.top }, "switch-lever");
