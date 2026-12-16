import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const demo = createRequire(new URL("../../../demo/package.json", import.meta.url));
const sharp = demo("sharp");
const directory = new URL("../../artifacts/about-photo-tone-review/", import.meta.url);
const imagePath = (file) => fileURLToPath(new URL(file, directory));
const r2 = fileURLToPath(new URL("../../../rnd/human-by-design/volumetric-point-cloud-r2/volumetric-front.png", import.meta.url));
const nameByPose = { intention: "Intention", origin: "Origin", practice: "Practice" };

function text(x, y, value, size = 15) {
  return `<text x="${x}" y="${y}" fill="#efede7" font-family="Arial,sans-serif" font-size="${size}">${value}</text>`;
}

async function loadPanel(source, pose, side) {
  const input = sharp(imagePath(`${source}-${pose}-${side}.png`));
  const { width, height } = await input.metadata();
  if (width !== side || height !== side) throw new Error(`Expected a ${side} px native canvas`);
  return input.png().toBuffer();
}

async function savePlate(file, side, poses, includeReference = false) {
  const left = 16;
  const top = 46;
  const second = left + side + 12;
  const third = second + side + 36;
  const width = (includeReference ? third : second) + side + left;
  const rowHeight = side + 32;
  const height = top + rowHeight * poses.length;
  const layers = [];
  let labels = text(left, 26, "A · Tono original") + text(second, 26, "B · Tono de la foto");
  for (const [index, pose] of poses.entries()) {
    const y = top + index * rowHeight;
    const [base, photo] = await Promise.all([
      loadPanel("blender", pose, side), loadPanel("photo-tone", pose, side),
    ]);
    layers.push({ input: base, left, top: y }, { input: photo, left: second, top: y });
    labels += text(left, y + side + 21, `${nameByPose[pose]} · ${side} × ${side} px`, 12);
  }
  if (includeReference) {
    const reference = await sharp(r2).resize(side, side).png().toBuffer();
    layers.push({ input: reference, left: third, top });
    labels += text(third, 26, "Referencia externa · R2 fotográfico");
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels}</svg>`);
  await sharp({ create: { width, height, channels: 3, background: "#151515" } })
    .composite([...layers, { input: svg, top: 0, left: 0 }]).png().toFile(imagePath(file));
}

async function saveGridPlate() {
  const width = 644;
  const height = 1030;
  const layers = [];
  let labels = text(16, 26, "Tono fotográfico · Retícula sobre el volumen") + text(328, 26, "Tono fotográfico · Retícula fija");
  for (const [index, pose] of ["origin", "intention", "practice"].entries()) {
    const top = 46 + index * 328;
    const [volume, grid] = await Promise.all([
      loadPanel("photo-tone", pose, 300), loadPanel("screen-grid", pose, 300),
    ]);
    layers.push({ input: volume, left: 16, top }, { input: grid, left: 328, top });
    labels += text(16, top + 319, nameByPose[pose], 12);
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels}</svg>`);
  await sharp({ create: { width, height, channels: 3, background: "#151515" } })
    .composite([...layers, { input: svg, top: 0, left: 0 }]).png().toFile(imagePath("reticula-comparacion-300.png"));
}

async function saveShapeNotes() {
  const [width, height] = [1244, 758];
  const photoTone = await loadPanel("photo-tone", "intention", 600);
  const reference = await sharp(r2).resize(600, 600).png().toBuffer();
  const labels = [
    text(16, 28, "Intention · Rasgos para revisar en Blender", 18),
    text(628, 28, "Referencia R2 · Encuadre fotográfico", 18),
    text(16, 675, "1  Ojo lejano · Cuenca, párpado y transición al puente nasal"),
    text(16, 702, "2  Barba y mandíbula · Volumen de la mejilla y unión con el cuello"),
    text(16, 729, "3  Pelo · Borde de la sien y volumen lateral de la silueta"),
  ];
  const marks = [
    { target: [378, 276], label: [474, 272] },
    { target: [286, 422], label: [428, 477] },
    { target: [337, 159], label: [452, 126] },
  ];
  const overlay = marks.map(({ target, label }, index) => {
    const [x, y] = [target[0] + 16, target[1] + 48];
    const [lx, ly] = [label[0] + 16, label[1] + 48];
    return `<path d="M${lx} ${ly}L${x} ${y}" stroke="#e1b877" stroke-width="1.4"/>
      <circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#e1b877" stroke-width="1.4"/>
      <circle cx="${lx}" cy="${ly}" r="13" fill="#30251a" stroke="#e1b877"/>
      ${text(lx - 4, ly + 5, index + 1, 14)}`;
  });
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels.join("")}${overlay.join("")}</svg>`);
  await sharp({ create: { width, height, channels: 3, background: "#151515" } }).composite([
    { input: photoTone, left: 16, top: 48 }, { input: reference, left: 628, top: 48 },
    { input: svg, top: 0, left: 0 },
  ]).png().toFile(imagePath("rasgos-para-blender.png"));
}

async function brightnessControl(side) {
  const images = await Promise.all(["blender", "photo-tone"].map((source) => loadPanel(source, "intention", side)));
  const pixels = await Promise.all(images.map((image) => sharp(image).removeAlpha().raw().toBuffer()));
  const sums = [0, 0];
  for (let i = 1; i < pixels[0].length; i += 3) {
    sums[0] += Math.max(0, pixels[0][i] - 8);
    sums[1] += Math.max(0, pixels[1][i] - 8);
  }
  return { baseline: sums[0], photoTone: sums[1], ratio: Number((sums[1] / sums[0]).toFixed(3)) };
}

await Promise.all([
  savePlate("intention-ab-600.png", 600, ["intention"], true),
  savePlate("intention-ab-300.png", 300, ["intention"], true),
]);
if (!process.argv.includes("--intention-only")) {
  await Promise.all([
    savePlate("tres-poses-ab-300.png", 300, ["origin", "intention", "practice"]),
    saveGridPlate(),
    saveShapeNotes(),
  ]);
}
const metrics = { 600: await brightnessControl(600), 300: await brightnessControl(300) };
await writeFile(imagePath("brightness-control.json"), JSON.stringify(metrics, null, 2) + "\n");
console.log(metrics);
