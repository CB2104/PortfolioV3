import { spawnSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const [take, ffmpeg = "ffmpeg", output = take, ...extra] = process.argv.slice(2);
if (!take || extra.length) throw new Error("Usage: node export.mjs <take-dir> [ffmpeg] [output-dir]");
const cuePath = join(take, "cues.json");
const source = join(take, "raw.webm");
const cuts = await readFile(join(output, "cuts.json"), "utf8").catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return readFile(cuePath, "utf8");
});
const cues = JSON.parse(cuts);
await mkdir(output, { recursive: true });

function encode(args) {
  const result = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-n", ...args], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("FFmpeg exited with status " + result.status);
}

function cut(name, start, end, minimum, maximum) {
  const duration = end - start;
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(duration) || duration < minimum || duration > maximum) {
    throw new Error(name + " cut outside its duration range: " + duration + " s");
  }
  encode(["-ss", String(start), "-i", source, "-t", duration.toFixed(3), "-an",
    "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium",
    "-crf", "21", "-maxrate", "2800k", "-bufsize", "5600k", "-movflags", "+faststart", join(output, name + ".mp4")]);
}

cut("preview", cues.previewStart, cues.previewEnd, 6, 8);
cut("showcase", cues.showcaseStart, cues.showcaseEnd, 15, 25);
encode(["-i", join(output, "preview.mp4"), "-frames:v", "1", "-vf", "hue=s=0",
  "-c:v", "libwebp", "-quality", "86", join(output, "poster.webp")]);

