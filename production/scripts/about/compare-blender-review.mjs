import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Use the same compositor as the original review sheet.
const demo = createRequire(new URL("../../../demo/package.json", import.meta.url));
const sharp = demo("sharp");
const output = new URL("../../artifacts/about-blender-match/", import.meta.url);
const sheets = new URL("../../../rnd/human-by-design/about-3d-review/", import.meta.url);
const pathFor = (name) => fileURLToPath(new URL(name, output));
const phases = ["Origin", "Intention", "Practice"];
const desktop = { file: "about-poses.png", size: 600, crop: (index) => [24 + 612 * index, 850] };
const mobile = { file: "about-poses-mobile-300.png", size: 300, crop: (index) => [0, 444 + 660 * index] };

const title = (x, y, value, size = 16) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="#efede7" font-family="Arial, sans-serif">${value}</text>`;

async function reference(frame, index) {
  const [left, top] = frame.crop(index);
  return sharp(fileURLToPath(new URL(frame.file, sheets)))
    .extract({ left, top, width: frame.size, height: frame.size }).png().toBuffer();
}

async function renderPlate(name, size, rows) {
  const left = 16;
  const gap = 12;
  const header = 40;
  const rowHeight = size + 38;
  const width = left * 2 + size * 2 + gap;
  const height = header + rowHeight * rows.length - 20;
  const second = left + size + gap;
  const images = [];
  let labels = title(left, 25, "Lámina de Blender") + title(second, 25, "Three.js · Chromium");
  for (const [index, row] of rows.entries()) {
    const top = header + index * rowHeight;
    images.push({ input: row.reference, left, top: top + 10 }, { input: row.browser, left: second, top: top + 10 });
    labels += title(left, top + size + 29, row.name + " · " + size + " × " + size + " px", 13);
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels}</svg>`);
  await sharp({ create: { width, height: height + 10, channels: 3, background: "#151515" } })
    .composite([...images, { input: svg, top: 0, left: 0 }]).png().toFile(pathFor(name));
}

async function row(frame, index) {
  const name = phases[index];
  const browser = sharp(pathFor(`three-${name.toLowerCase()}-${frame.size}.png`));
  const { width, height } = await browser.metadata();
  if (width !== frame.size || height !== frame.size) throw new Error(`Expected a native ${frame.size} px square`);
  return {
    name, reference: await reference(frame, index),
    browser: await browser.png().toBuffer(),
  };
}

async function comparePortraits({ reference, browser }, size) {
  const raw = (image) => sharp(image).removeAlpha().raw().toBuffer();
  const [a, b] = await Promise.all([raw(reference), raw(browser)]);
  const regions = {
    portrait: [0, 0, 600, 600],
    pelo: [153, 70, 452, 227],
    orejaCercana: [160, 244, 209, 361],
    orejaLejana: [404, 244, 437, 361],
    cuello: [189, 433, 400, 529],
  };
  return Object.fromEntries(Object.entries(regions).map(([region, box]) => {
    let sumA = 0;
    let sumB = 0;
    let difference = 0;
    let pixels = 0;
    const [left, top, right, bottom] = box.map((value) => Math.round(value * size / 600));
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        // The printed dot-matrix tag is outside the portrait.
        if (x < (size === 300 ? 80 : 128) && y < (size === 300 ? 30 : 43)) continue;
        const offset = 3 * (y * size + x);
        const inkA = Math.max(0, a[offset + 1] - 8);
        const inkB = Math.max(0, b[offset + 1] - 8);
        sumA += inkA;
        sumB += inkB;
        difference += Math.abs(inkA - inkB);
        pixels++;
      }
    }
    return [region, {
      relativeInk: Number((sumB / sumA).toFixed(3)),
      meanAbsoluteDifference: Number((difference / pixels).toFixed(2)),
    }];
  }));
}

const intention600 = await row(desktop, 1);
const intention300 = await row(mobile, 1);
await Promise.all([
  renderPlate("intention-600.png", 600, [intention600]),
  renderPlate("intention-300.png", 300, [intention300]),
]);
if (!process.argv.includes("--intention-only")) {
  const all = await Promise.all([0, 1, 2].map((index) => row(mobile, index)));
  await renderPlate("tres-poses-300.png", 300, all);
}
const metrics = {
  intention600: await comparePortraits(intention600, 600),
  intention300: await comparePortraits(intention300, 300),
};
await writeFile(pathFor("intention-comparison.json"), JSON.stringify(metrics, null, 2) + "\n");
console.log(metrics);
