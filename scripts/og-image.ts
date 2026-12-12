/**
 * Generates public/brand/og.png (1200×630 social preview) from the logo and brand colours.
 * Run: npx tsx scripts/og-image.ts
 */
import fs from "node:fs";
import sharp from "sharp";

const logo = fs.readFileSync("public/brand/vamos-logo.svg", "utf8").replaceAll("#16291f", "#f6f5ee");
const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><radialGradient id="g" cx="78%" cy="8%" r="95%"><stop offset="0" stop-color="#3f6a3c"/><stop offset="0.5" stop-color="#1a3125"/><stop offset="1" stop-color="#12241a"/></radialGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <g fill="none" stroke="#f6f5ee" stroke-opacity="0.12" stroke-width="3">
    <rect x="60" y="60" width="1080" height="510"/><line x1="60" y1="125" x2="1140" y2="125"/><line x1="60" y1="505" x2="1140" y2="505"/>
    <line x1="330" y1="125" x2="330" y2="505"/><line x1="870" y1="125" x2="870" y2="505"/><line x1="330" y1="315" x2="870" y2="315"/>
  </g>
  <rect x="0" y="606" width="1200" height="24" fill="#c2d14b"/>
</svg>`;

(async () => {
  const mark = await sharp(Buffer.from(logo)).resize({ width: 600 }).png().toBuffer();
  const { height = 270 } = await sharp(mark).metadata();
  await sharp(Buffer.from(bg))
    .composite([{ input: mark, left: 300, top: Math.round((606 - height) / 2) }])
    .png({ compressionLevel: 9 })
    .toFile("public/brand/og.png");
  console.log("✓ public/brand/og.png");
})();
