// Makes the 1200×630 share images from the originals in this folder. Run: node assets/source/shop/build-og.mjs
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const OUT = "public/assets/shop";
const SLUGS = ["b2c-commerce-developer", "agentforce-sales-consultant"];

await mkdir(OUT, { recursive: true });
for (const slug of SLUGS) {
  const name = `og-guide-${slug}.png`;
  const { size } = await sharp(`assets/source/shop/${name}`).resize(1200, 630, { fit: "cover" }).png({ palette: true, quality: 90, effort: 10 }).toFile(`${OUT}/${name}`);
  console.log(name, `${Math.round(size / 1024)} KB`);
}
