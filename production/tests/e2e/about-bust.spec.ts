import { mkdir, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { ABOUT_BLENDER_CAMERA, ABOUT_BLENDER_GAZES } from "../../src/features/home/about-bust-blender";
import { ABOUT_STACKED_GAZES, measureAboutGazes, type AboutChapterIndex } from "../../src/features/home/about-story-motion";

test.use({
  channel: process.env.ABOUT_BROWSER_CHANNEL,
  launchOptions: {
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

type BustFrame = {
  yaw: number; pitch: number; roll: number; scatter: number; instances: number;
  span: number; cameraY: number; cameraZ: number; depthTriangles: number;
};
declare global {
  interface Window {
    aboutReviewFrames: BustFrame[];
    aboutReviewMidTurn?: true | string;
    stopAboutReviewVideo?: () => Promise<string>;
  }
}

const output = "artifacts/about-3d-review";
const blenderOutput = "artifacts/about-blender-match";
const photoOutput = "artifacts/about-photo-tone-review";
const chapters = ["origin", "intention", "practice"] as const;
const portrait = (page: Page) => page.locator("[data-about-portrait]");
const canvas = (page: Page) => portrait(page).locator("canvas");
const chapter = (page: Page, id: string) => page.locator(`[data-about-chapter="${id}"] button`);
const history = (page: Page) => page.evaluate(() => window.aboutReviewFrames);
const latest = (page: Page) => page.evaluate(() => window.aboutReviewFrames.at(-1));
const round = (value: number) => Number(value.toFixed(4));

async function openAbout(page: Page, source?: "fixture" | "blender" | "photo-tone", grid = false) {
  await page.goto(source ? `/?about3d=${source}${grid ? "&aboutGrid=screen" : ""}#about` : "/#about");
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
}

async function instrumentDrawing(page: Page) {
  await page.addInitScript(() => {
    window.aboutReviewFrames = [];
    const proto = WebGL2RenderingContext.prototype;
    const locations = new WeakMap<WebGLUniformLocation, string>();
    const state = new WeakMap<WebGL2RenderingContext, Omit<BustFrame, "instances">>();
    const isAbout = (context: WebGL2RenderingContext) =>
      context.canvas instanceof HTMLCanvasElement && Boolean(context.canvas.closest("[data-about-bust-source]"));
    function current(context: WebGL2RenderingContext) {
      let frame = state.get(context);
      if (!frame) {
        frame = { yaw: 0, pitch: 0, roll: 0, scatter: 0, span: 0, cameraY: 0, cameraZ: 0, depthTriangles: 0 };
        state.set(context, frame);
      }
      return frame;
    }
    const getLocation = proto.getUniformLocation;
    proto.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (location && isAbout(this)) locations.set(location, name);
      return location;
    };
    const setFloat = proto.uniform1f;
    proto.uniform1f = function (location, value) {
      if (location && locations.get(location) === "uScatter") current(this).scatter = value;
      return setFloat.call(this, location, value);
    };
    const setMatrix = proto.uniformMatrix4fv;
    proto.uniformMatrix4fv = function (location, transpose, values, offset = 0, length = 0) {
      if (location && locations.get(location) === "modelViewMatrix") {
        const frame = current(this);
        const matrix = Array.from(values);
        frame.yaw = Math.atan2(matrix[offset + 8], matrix[offset + 10]);
        frame.pitch = Math.asin(-matrix[offset + 9]);
        frame.roll = Math.atan2(matrix[offset + 1], matrix[offset + 5]);
        frame.cameraY = -matrix[offset + 13];
        frame.cameraZ = -matrix[offset + 14];
      } else if (location && locations.get(location) === "projectionMatrix") {
        current(this).span = 2 / Array.from(values)[offset];
      }
      return setMatrix.call(this, location, transpose, values, offset, length);
    };
    const drawSurface = proto.drawElements;
    proto.drawElements = function (mode, count, type, offset) {
      if (isAbout(this)) current(this).depthTriangles = count / 3;
      return drawSurface.call(this, mode, count, type, offset);
    };
    const draw = proto.drawElementsInstanced;
    proto.drawElementsInstanced = function (mode, count, type, offset, instances) {
      draw.call(this, mode, count, type, offset, instances);
      if (!isAbout(this)) return;
      const frame = current(this);
      window.aboutReviewFrames.push({ ...frame, instances });
      if (window.aboutReviewMidTurn === true && Math.abs(frame.yaw) < 0.09 && this.canvas instanceof HTMLCanvasElement) {
        window.aboutReviewMidTurn = this.canvas.toDataURL("image/png");
      }
    };
  });
}

async function preserveReviewFrame(page: Page) {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(getContext, canvas, args) {
        if (args[0] === "webgl2" && canvas instanceof HTMLCanvasElement && canvas.closest("[data-about-portrait]")) {
          return Reflect.apply(getContext, canvas, ["webgl2", { ...args[1], preserveDrawingBuffer: true }]);
        }
        return Reflect.apply(getContext, canvas, args);
      },
    });
  });
}

async function setReviewSquare(page: Page, side: number) {
  await page.addStyleTag({ content: `
    [data-about-portrait] { inline-size: ${side}px !important; block-size: ${side}px !important; }
    [class*="annotationRule"]::before { visibility: hidden; }
  ` });
}

async function saveCanvas(page: Page, file: string, directory = blenderOutput) {
  const image = await canvas(page).evaluate((element: HTMLCanvasElement) => element.toDataURL("image/png"));
  await writeFile(`${directory}/${file}`, Buffer.from(image.split(",")[1], "base64"));
}

async function recordBlenderTurn(page: Page, directory = blenderOutput) {
  await chapter(page, "origin").click();
  await reachPose(page, 0, true);
  await canvas(page).evaluate((source: HTMLCanvasElement) => {
    const video = document.createElement("canvas");
    video.width = source.width + 40;
    video.height = source.height + 76;
    const ctx = video.getContext("2d", { alpha: false })!;
    const stream = video.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 5_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    let frame = 0;
    const draw = () => {
      const active = document.querySelector<HTMLElement>('[data-about-chapter][data-active="true"]');
      const chapter = active?.dataset.aboutChapter ?? "origin";
      ctx.fillStyle = "#151515";
      ctx.fillRect(0, 0, video.width, video.height);
      ctx.drawImage(source, 20, 48);
      ctx.fillStyle = "#efede7";
      ctx.font = "20px sans-serif";
      ctx.fillText(chapter[0].toUpperCase() + chapter.slice(1), 20, 33);
      ctx.textAlign = "right";
      ctx.font = "14px sans-serif";
      ctx.fillText("About · Three.js", video.width - 20, 33);
      ctx.textAlign = "left";
      frame = requestAnimationFrame(draw);
    };
    window.stopAboutReviewVideo = () => new Promise<string>((resolve, reject) => {
      recorder.onerror = (event) => reject(event);
      recorder.onstop = () => {
        cancelAnimationFrame(frame);
        stream.getTracks().forEach((track) => track.stop());
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
      };
      recorder.stop();
    });
    recorder.start();
    draw();
  });
  await page.waitForTimeout(700);
  for (const index of [1, 2] as const) {
    await page.evaluate(() => { window.aboutReviewMidTurn = true; });
    await chapter(page, chapters[index]).click();
    await reachPose(page, index, true);
    const middle = await page.evaluate(() => window.aboutReviewMidTurn);
    expect(typeof middle).toBe("string");
    await writeFile(`${directory}/medio-hacia-${chapters[index]}.png`, Buffer.from((middle as string).split(",")[1], "base64"));
    await page.waitForTimeout(850);
  }
  const recording = await page.evaluate(() => window.stopAboutReviewVideo!());
  const bytes = Buffer.from(recording.split(",")[1], "base64");
  expect(bytes.length).toBeGreaterThan(50_000);
  expect(bytes.subarray(0, 4).toString("hex")).toBe("1a45dfa3");
  await writeFile(`${directory}/giro-tres-capitulos.webm`, bytes);
}

async function reachPose(page: Page, index: AboutChapterIndex, blender = false) {
  await expect.poll(async () => {
    const { frame, layout } = await page.evaluate((useSheet) => {
      const frame = window.aboutReviewFrames.at(-1);
      if (useSheet || !matchMedia("(min-width: 1000px)").matches) return { frame, layout: null };
      const center = (selector: string) => {
        const { left, top, width, height } = document.querySelector(selector)!.getBoundingClientRect();
        return { x: left + width / 2, y: top + height / 2, width, height };
      };
      return {
        frame,
        layout: {
          portrait: center("[data-about-portrait]"),
          headings: [
            center('[data-about-chapter="origin"] h3'),
            center('[data-about-chapter="intention"] h3'),
            center('[data-about-chapter="practice"] h3'),
          ] as const,
        },
      };
    }, blender);
    if (!frame) return Infinity;
    const gazes = blender ? ABOUT_BLENDER_GAZES
      : layout ? measureAboutGazes(layout.portrait, layout.headings) : ABOUT_STACKED_GAZES;
    const expected = gazes[index];
    return Math.hypot(frame.pitch - expected.pitch, frame.yaw - expected.yaw, frame.roll - expected.roll);
  }, { timeout: 12000 }).toBeLessThan(0.00001);
  return (await latest(page))!;
}

async function saveEvidence(name: string, data: unknown) {
  await mkdir(output, { recursive: true });
  await writeFile(`${output}/${name}.json`, JSON.stringify(data, null, 2) + "\n");
}

test("desktop poses, keyboard, rapid reversal, hover and viewport pause", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1366, height: 900 });
  await instrumentDrawing(page);
  await openAbout(page, "fixture");
  await expect(canvas(page)).toBeVisible({ timeout: 45000 });
  await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "fixture");
  await expect(page.locator("[data-story-pinned]")).toHaveCount(1);

  const frames = [];
  for (const index of [0, 1, 2] as const) {
    const id = chapters[index];
    const button = chapter(page, id);
    if (id === "intention") {
      await chapter(page, "origin").focus();
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      await page.keyboard.press("Enter");
    } else if (id === "practice") {
      await button.click();
    }
    await expect(button).toHaveAttribute("aria-expanded", "true");
    frames.push(await reachPose(page, index));
    await canvas(page).screenshot({ path: `${output}/desktop-${id}.png` });
  }
  expect(frames[0].yaw).toBeLessThan(-0.2);
  expect(frames[0].pitch).toBeLessThan(-0.1);
  expect(frames[1].yaw).toBeGreaterThan(0.2);
  expect(frames[2].yaw).toBeLessThan(-0.2);
  expect(frames[2].pitch).toBeGreaterThan(0.05);

  const box = (await canvas(page).boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.51, box.y + box.height * 0.39);
  await expect.poll(async () => (await latest(page))!.scatter).toBeGreaterThan(0.65);
  await canvas(page).screenshot({ path: `${output}/desktop-hover.png` });

  const startingFrame = (await history(page)).length;
  await chapter(page, "intention").evaluate((button: HTMLElement) => button.click());
  await expect.poll(async () => (await latest(page))!.yaw).toBeGreaterThan(frames[2].yaw + 0.15);
  const turning = (await latest(page))!;
  await chapter(page, "origin").evaluate((button: HTMLElement) => button.click());
  await expect(chapter(page, "origin")).toHaveAttribute("aria-expanded", "true");
  const returned = await reachPose(page, 0);
  expect(returned.yaw).toBeCloseTo(frames[0].yaw, 3);
  await expect.poll(async () => (await latest(page))!.scatter).toBe(0);
  const rapid = (await history(page)).slice(startingFrame);
  expect(rapid.some((frame, index) => index > 0 && frame.yaw < rapid[index - 1].yaw)).toBe(true);
  const maxRapidStep = Math.max(...rapid.slice(1).map((frame, index) =>
    Math.hypot(frame.yaw - rapid[index].yaw, frame.pitch - rapid[index].pitch)));
  expect(maxRapidStep).toBeLessThan(0.37);

  const beforeWheel = await page.evaluate(() => scrollY);
  await page.mouse.move(90, 110);
  await page.mouse.wheel(0, 535);
  await expect(chapter(page, "intention")).toHaveAttribute("aria-expanded", "true");
  await page.mouse.wheel(0, -535);
  await expect(chapter(page, "origin")).toHaveAttribute("aria-expanded", "true");
  const scrolled = await reachPose(page, 0);
  expect(scrolled.yaw).toBeCloseTo(frames[0].yaw, 3);
  expect(Math.abs(await page.evaluate(() => scrollY) - beforeWheel)).toBeLessThan(8);

  await chapter(page, "intention").evaluate((button: HTMLElement) => button.click());
  await expect.poll(async () => (await latest(page))!.yaw).toBeGreaterThan(frames[0].yaw + 0.15);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(portrait(page)).not.toBeInViewport();
  await page.waitForTimeout(220);
  const pausedFrames = (await history(page)).length;
  await page.waitForTimeout(180);
  expect(await history(page)).toHaveLength(pausedFrames);
  await saveEvidence("desktop", {
    viewport: page.viewportSize(), source: "fixture", keyboard: "Tab, Enter",
    poses: frames.map(({ yaw, pitch, instances }) => ({ yaw: round(yaw), pitch: round(pitch), instances })),
    rapidReversal: { turning: round(turning.yaw), returned: round(returned.yaw), maxFrameStep: round(maxRapidStep) },
    hoverRecomposedDuringChapterChange: true, reversedWheelRestoredOrigin: true,
    framesWhileOffscreen: 0,
  });
});

test.describe("touch emulation", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test("stacked poses, touch release, native swipe and pinch", async ({ page }) => {
    test.setTimeout(90000);
    await instrumentDrawing(page);
    await openAbout(page, "fixture");
    await expect(canvas(page)).toBeVisible({ timeout: 45000 });
    const frames = [];
    for (const index of [0, 1, 2] as const) {
      const id = chapters[index];
      const button = chapter(page, id);
      if (id !== "origin") await button.tap();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      frames.push(await reachPose(page, index));
      await canvas(page).screenshot({ path: `${output}/mobile-${id}.png` });
    }
    expect(frames.map(({ yaw, pitch }) => [round(yaw), round(pitch)])).toEqual([
      [-0.30, -0.16], [0.40, 0.01], [-0.29, 0.19],
    ]);
    const session = await page.context().newCDPSession(page);
    const box = (await canvas(page).boundingBox())!;
    const x = Math.round(box.x + box.width * 0.51);
    const y = Math.round(box.y + box.height * 0.43);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number; id?: number }[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [{ x, y }]);
    await page.waitForTimeout(90);
    expect((await latest(page))!.scatter).toBe(0);
    await touch("touchEnd", []);
    await expect.poll(async () => (await latest(page))!.scatter, { intervals: [25, 30, 50] }).toBeGreaterThan(0.50);
    await canvas(page).screenshot({ path: `${output}/mobile-tap.png` });
    await expect.poll(async () => (await latest(page))!.scatter).toBe(0);

    const beforeSwipe = await page.evaluate(() => scrollY);
    const beforeGestures = (await history(page)).length;
    await touch("touchStart", [{ x, y }]);
    for (let step = 1; step <= 8; step++) {
      await touch("touchMove", [{ x, y: y - step * 15 }]);
    }
    await touch("touchEnd", []);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(beforeSwipe + 25);
    const swipeDelta = await page.evaluate((start) => scrollY - start, beforeSwipe);

    await canvas(page).scrollIntoViewIfNeeded();
    const pinchBox = (await canvas(page).boundingBox())!;
    const pinchX = Math.round(pinchBox.x + pinchBox.width / 2);
    const pinchY = Math.round(pinchBox.y + pinchBox.height / 2);
    const pair = (radius: number) => [
      { x: pinchX - radius, y: pinchY, id: 1 },
      { x: pinchX + radius, y: pinchY, id: 2 },
    ];
    await touch("touchStart", pair(32));
    for (let radius = 37; radius <= 102; radius += 5) {
      await touch("touchMove", pair(radius));
    }
    await touch("touchEnd", []);
    await expect.poll(() => page.evaluate(() => visualViewport?.scale ?? 1)).toBeGreaterThan(1.15);
    const scale = await page.evaluate(() => visualViewport?.scale);
    expect((await history(page)).slice(beforeGestures).every((frame) => frame.scatter === 0)).toBe(true);
    await saveEvidence("mobile-emulated", {
      viewport: page.viewportSize(), deviceScaleFactor: 2,
      poses: frames.map(({ yaw, pitch }) => ({ yaw: round(yaw), pitch: round(pitch) })),
      noDispersionBeforeRelease: true, tapRecomposed: true,
      swipeDelta, pinchScale: scale, noDispersionDuringGestures: true,
    });
  });
});

test("poster, context loss and restore, preference teardown, and review asset fallback", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1366, height: 900 });
  let assetRequests = 0;
  page.on("request", (request) => { if (request.url().includes("/api/about-bust")) assetRequests++; });
  await openAbout(page);
  await expect(portrait(page).locator("video")).toBeVisible({ timeout: 45000 });
  await expect(portrait(page)).not.toHaveAttribute("data-about-bust-source", /./);
  expect(assetRequests).toBe(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAbout(page, "fixture");
  const poster = portrait(page).locator("img");
  await expect(poster).toHaveAttribute("src", "/about/736.webp");
  await expect(poster).toBeVisible();
  await expect(canvas(page)).toBeHidden();
  expect(assetRequests).toBe(0);
  await poster.screenshot({ path: `${output}/poster-reduced-motion.png` });

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas(page)).toBeVisible({ timeout: 45000 });
  await canvas(page).evaluate((element: HTMLCanvasElement) => {
    const extension = element.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    element.addEventListener("webglcontextlost", () => setTimeout(() => extension.restoreContext(), 1500), { once: true });
    extension.loseContext();
  });
  await expect(canvas(page)).toBeHidden();
  await poster.screenshot({ path: `${output}/poster-context-loss.png` });
  await expect(canvas(page)).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas(page)).toBeHidden();
  await expect(portrait(page)).not.toHaveAttribute("data-about-bust-source", /./);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas(page)).toBeVisible();

  await page.route("**/api/about-bust?source=blender", (route) => route.fulfill({ status: 404 }));
  await openAbout(page, "blender");
  await expect(canvas(page)).toBeVisible();
  await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "fixture");
  await page.unroute("**/api/about-bust?source=blender");
  await page.route("**/api/about-bust?source=blender", (route) => route.fulfill({ json: { version: 2 } }));
  const invalidAsset = page.waitForResponse("**/api/about-bust?source=blender");
  await page.reload();
  await invalidAsset;
  await expect(canvas(page)).toBeHidden();
  await expect(poster).toBeVisible();
  await saveEvidence("fallbacks", {
    offByDefault: true, prefersReducedMotion: "poster, no asset request",
    realWebGLContextLoss: "poster then restored canvas", preferenceChange: "dispose and reinitialize",
    missingBlenderSimulated: "fixture", malformedBlenderSimulated: "poster",
  });
});

for (const layout of ["desktop", "mobile"] as const) {
  test.describe(`Blender candidate ${layout}`, () => {
    const mobile = layout === "mobile";
    const side = mobile ? 300 : 600;
    test.use({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1536, height: 1060 },
      isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    });

    test("renders three poses using the local export", async ({ page, request }) => {
      test.setTimeout(90000);
      const asset = await request.get("/api/about-bust?source=blender");
      test.skip(asset.status() === 404, "The Blender export is optional in this checkout");
      expect(asset.ok()).toBe(true);
      const data = await asset.json();
      await instrumentDrawing(page);
      await preserveReviewFrame(page);
      await openAbout(page, "blender");
      await setReviewSquare(page, side);
      await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "blender", { timeout: 45000 });
      await expect(canvas(page)).toBeVisible();
      await mkdir(blenderOutput, { recursive: true });
      const poses = [];
      for (const index of process.env.ABOUT_INTENTION_ONLY === "1" ? [1] as const : [1, 0, 2] as const) {
        const id = chapters[index];
        const button = chapter(page, id);
        await (mobile ? button.tap() : button.click());
        await expect(button).toHaveAttribute("aria-expanded", "true");
        const frame = await reachPose(page, index, true);
        expect(frame.instances).toBe(data.points.length);
        expect(frame.depthTriangles).toBeGreaterThan(0);
        expect(frame.span).toBeCloseTo(ABOUT_BLENDER_CAMERA.span, 6);
        expect(frame.cameraY).toBeCloseTo(ABOUT_BLENDER_CAMERA.y, 6);
        expect(frame.cameraZ).toBeCloseTo(ABOUT_BLENDER_CAMERA.z, 6);
        const buffer = await canvas(page).evaluate((element: HTMLCanvasElement) => [element.width, element.height]);
        expect(buffer).toEqual([side, side]);
        poses.push({ chapter: id, yaw: round(frame.yaw), pitch: round(frame.pitch), roll: round(frame.roll),
          depthTriangles: frame.depthTriangles });
        await saveCanvas(page, `three-${id}-${side}.png`);
      }
      if (!mobile && process.env.ABOUT_RECORD_TURN === "1") await recordBlenderTurn(page);
      await writeFile(`${blenderOutput}/three-${side}.json`, JSON.stringify({
        source: "about-bust-v1.json", viewport: page.viewportSize(), side,
        points: data.points.length, camera: ABOUT_BLENDER_CAMERA, poses,
      }, null, 2) + "\n");
    });
  });
}

test("photo tone accepts the current bust with different tones and reports unavailable or invalid variants", async ({ page, request }) => {
  test.setTimeout(120000);
  const asset = await request.get("/api/about-bust?source=blender");
  test.skip(asset.status() === 404, "The Blender export is optional in this checkout");
  expect(asset.ok()).toBe(true);
  const base = await asset.json();
  const tonesOnly = { ...base, points: base.points.map((row: number[]) => row.map((value, column) => column === 6 ? value * 0.8 : value)) };
  const changedShape = { ...tonesOnly, bounds: { ...base.bounds, max: [0.99, ...base.bounds.max.slice(1)] } };
  const candidate = "**/api/about-bust?source=photo-tone";
  await instrumentDrawing(page);

  await page.route(candidate, (route) => route.fulfill({ status: 404 }));
  await openAbout(page, "photo-tone");
  await expect(portrait(page)).toHaveAttribute("data-about-bust-tone-review", "missing", { timeout: 45000 });
  await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "blender");
  await expect(canvas(page)).toBeVisible();

  await page.unroute(candidate);
  await page.route(candidate, (route) => route.fulfill({ json: changedShape }));
  await page.reload();
  await expect(portrait(page)).toHaveAttribute("data-about-bust-tone-review", "invalid", { timeout: 45000 });
  await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "blender");
  await expect(canvas(page)).toBeVisible();

  await page.unroute(candidate);
  await page.route(candidate, (route) => route.fulfill({ json: tonesOnly }));
  await page.reload();
  await expect(portrait(page)).toHaveAttribute("data-about-bust-tone-review", "ready", { timeout: 45000 });
  await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "photo-tone");
  await expect(canvas(page)).toBeVisible();
  const frame = await reachPose(page, 0, true);
  expect(frame.instances).toBe(base.points.length);
  expect(frame.depthTriangles).toBeGreaterThan(0);
});

for (const side of [600, 300] as const) {
  test.describe(`photo tone real export ${side} px`, () => {
    const mobile = side === 300;
    test.use({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1536, height: 1060 },
      isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    });

    test("captures original and photo tone with the same draw configuration", async ({ page, request }) => {
      test.setTimeout(135000);
      const candidate = await request.get("/api/about-bust?source=photo-tone");
      test.skip(candidate.status() === 404, "The photo tone export has not arrived yet");
      expect(candidate.ok()).toBe(true);
      const data = await candidate.json();
      await instrumentDrawing(page);
      await preserveReviewFrame(page);
      await mkdir(photoOutput, { recursive: true });
      const configurations: Record<string, Record<string, unknown>> = {};
      for (const source of ["blender", "photo-tone"] as const) {
        configurations[source] = {};
        await openAbout(page, source);
        await setReviewSquare(page, side);
        await expect(portrait(page)).toHaveAttribute("data-about-bust-source", source, { timeout: 45000 });
        await expect(canvas(page)).toBeVisible();
        for (const index of process.env.ABOUT_PHOTO_INTENTION_ONLY === "1" ? [1] as const : [1, 0, 2] as const) {
          const id = chapters[index];
          await (mobile ? chapter(page, id).tap() : chapter(page, id).click());
          await expect(chapter(page, id)).toHaveAttribute("aria-expanded", "true");
          const frame = await reachPose(page, index, true);
          expect(frame.instances).toBe(data.points.length);
          expect(frame.depthTriangles).toBeGreaterThan(0);
          expect(await canvas(page).evaluate((element: HTMLCanvasElement) => [element.width, element.height])).toEqual([side, side]);
          await saveCanvas(page, `${source}-${id}-${side}.png`, photoOutput);
          configurations[source][id] = { ...frame, yaw: round(frame.yaw), pitch: round(frame.pitch), roll: round(frame.roll) };
        }
      }
      expect(configurations["photo-tone"]).toEqual(configurations.blender);
      if (mobile && process.env.ABOUT_RECORD_PHOTO === "1") await recordBlenderTurn(page, photoOutput);
      await writeFile(`${photoOutput}/draw-${side}.json`, JSON.stringify(configurations, null, 2) + "\n");
    });
  });
}

test.describe("photo tone fixed grid review", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });

  test("keeps a fixed lattice while resampling pose and luminance", async ({ page, request }) => {
    test.setTimeout(120000);
    const candidate = await request.get("/api/about-bust?source=photo-tone");
    test.skip(candidate.status() === 404, "The photo tone export has not arrived yet");
    expect(candidate.ok()).toBe(true);
    await instrumentDrawing(page);
    await preserveReviewFrame(page);
    await openAbout(page, "photo-tone", true);
    await setReviewSquare(page, 300);
    await expect(portrait(page)).toHaveAttribute("data-about-bust-source", "photo-tone", { timeout: 45000 });
    await expect(portrait(page)).toHaveAttribute("data-about-bust-grid", "screen");
    await expect(canvas(page)).toBeVisible();
    const directory = `${photoOutput}/grid`;
    await mkdir(directory, { recursive: true });

    const poses = [];
    for (const index of [1, 0, 2] as const) {
      const id = chapters[index];
      await chapter(page, id).tap();
      await expect(chapter(page, id)).toHaveAttribute("aria-expanded", "true");
      const frame = await reachPose(page, index, true);
      expect(frame.instances).toBe(159 ** 2);
      expect(frame.depthTriangles).toBeGreaterThan(0);
      expect(frame.span).toBeCloseTo(ABOUT_BLENDER_CAMERA.span, 6);
      await saveCanvas(page, `screen-grid-${id}-300.png`, photoOutput);
      poses.push({ chapter: id, ...frame });
    }
    if (process.env.ABOUT_RECORD_PHOTO === "1") await recordBlenderTurn(page, directory);
    await writeFile(`${directory}/draw-300.json`, JSON.stringify({ cells: 159 ** 2, poses }, null, 2) + "\n");
  });
});
