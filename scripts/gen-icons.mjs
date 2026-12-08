// Renders PNG icons from public/icons/icon.svg (two opposing arrows = two-way obligations).
import sharp from "sharp";
import { readFileSync } from "node:fs";
const svg = readFileSync("public/icons/icon.svg");
const jobs = [["icon-192.png", 192, 0], ["icon-512.png", 512, 0], ["apple-touch-icon.png", 180, 0], ["icon-maskable-512.png", 512, 80]];
for (const [name, size, pad] of jobs) {
  const inner = size - pad * 2;
  const img = await sharp(svg).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: "#14161c" } }).composite([{ input: img, left: pad, top: pad }]).png().toFile(`public/icons/${name}`);
}
console.log("icons ok");
