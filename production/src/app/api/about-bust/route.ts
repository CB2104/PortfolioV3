import { readFile } from "node:fs/promises";
import path from "node:path";

const headers = { "Cache-Control": "no-store", "Content-Type": "application/json" };
const reviewFiles = {
  blender: "about-bust-v1.json",
  "blender-depth": "about-bust-depth-v1.bin.gz",
  "photo-tone": "about-bust-photo-tone-v1.json",
} as const;

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response(null, { status: 404 });

  const source = new URL(request.url).searchParams.get("source");
  if (source === "fixture") {
    const { createAboutBustFixture } = await import("@/features/home/about-bust-fixture");
    return Response.json(createAboutBustFixture(), { headers });
  }
  if (source !== "blender" && source !== "blender-depth" && source !== "photo-tone") {
    return new Response(null, { status: 404, headers });
  }

  const depth = source === "blender-depth";
  const candidatePath = path.resolve(
    process.cwd(), "../rnd/human-by-design/about-3d-review",
    reviewFiles[source],
  );
  try {
    if (depth) {
      const data = await readFile(candidatePath);
      return new Response(new Uint8Array(data), {
        headers: { ...headers, "Content-Type": "application/gzip" },
      });
    }
    return new Response(await readFile(candidatePath, "utf8"), { headers });
  } catch (error) {
    const status = (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 500;
    return new Response(null, { status, headers });
  }
}
