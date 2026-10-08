import sharp from "sharp";
import path from "path";

// Removes the white background from media/court of arm.png without
// touching the emblem's own white elements (the two white fimbriation
// stripes in the shield, the white rooster, the white HARAMBEE lettering)
// -- a flat color threshold would punch holes in those. Instead this does
// a flood fill of near-white pixels starting ONLY from the four image
// corners/border, so only background connected to the outside edge is
// cleared; enclosed white shapes are never visited and stay opaque.
async function main() {
  const srcPath = path.resolve(process.cwd(), "media/court of arm.png");
  const outPath = path.resolve(process.cwd(), "client/src/assets/kenya-coat-of-arms.png");

  const img = sharp(srcPath).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  const isNearWhite = (idx: number) => {
    const r = data[idx], g = data[idx + 1], b = data[idx + 2];
    return r > 235 && g > 235 && b > 235;
  };

  const visited = new Uint8Array(width * height);
  const stack: number[] = [];
  const pushIfWhite = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    const idx = p * channels;
    if (!isNearWhite(idx)) return;
    visited[p] = 1;
    stack.push(p);
  };

  for (let x = 0; x < width; x++) { pushIfWhite(x, 0); pushIfWhite(x, height - 1); }
  for (let y = 0; y < height; y++) { pushIfWhite(0, y); pushIfWhite(width - 1, y); }

  // Enclosed background "holes" -- fully walled off by solid outline, so
  // the border-seeded fill above never reaches them, yet they're still
  // background (gaps between a lion's limbs and the shield, the open sky
  // beside each mountain slope), not design whites. Identified by running
  // connected-component analysis over every near-white region in the
  // source 1024x1024 image and checking each one's position against the
  // protected design whites (the two flag fimbriation stripes ~y360-389 &
  // y602-626, the shield's own outline border x346-673/y173-826, the
  // rooster cluster ~x455-600/y420-586, and the 8 HARAMBEE letters
  // ~y887-969) -- these 7 points fall in none of those and are confirmed
  // disconnected from the border fill, so seeding them here reconstructs
  // exactly their own enclosed component without touching anything else.
  const extraHoleSeeds: Array<[number, number]> = [
    [745, 555], [276, 554], // gaps between each lion's upper limb and the shield
    [200, 700], [796, 712], // open background beside each mountain slope
    [659, 339], [363, 336], // small gaps near each lion's raised spear arm
    [849, 779],             // background sliver right of the mountain scene
  ];
  for (const [sx, sy] of extraHoleSeeds) pushIfWhite(sx, sy);

  while (stack.length) {
    const p = stack.pop()!;
    const x = p % width, y = Math.floor(p / width);
    data[p * channels + 3] = 0; // transparent
    // 8-connectivity (incl. diagonals) so the fill can seep through the
    // thin 1px anti-aliased gaps between the artwork's silhouette parts
    // (e.g. between a lion's limbs and the shield) that true 4-connectivity
    // treats as sealed, while enclosed design whites (flag fimbriation
    // stripes, HARAMBEE lettering, the rooster) stay genuinely walled off
    // by solid black outline on all sides and are never reached.
    pushIfWhite(x + 1, y); pushIfWhite(x - 1, y);
    pushIfWhite(x, y + 1); pushIfWhite(x, y - 1);
    pushIfWhite(x + 1, y + 1); pushIfWhite(x - 1, y - 1);
    pushIfWhite(x + 1, y - 1); pushIfWhite(x - 1, y + 1);
  }

  await sharp(data, { raw: { width, height, channels } })
    .png()
    .trim()
    .toFile(outPath);

  console.log("Wrote", outPath);
}

main().catch((e) => { console.error(e); process.exit(1); });
