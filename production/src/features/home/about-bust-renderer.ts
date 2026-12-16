import * as THREE from "three";
import type { AboutBust } from "./about-bust-asset";
import { ABOUT_BLENDER_CAMERA, type AboutBustSurface } from "./about-bust-blender";
import { createAboutScreenGrid } from "./about-bust-screen-grid";
import { dotCoverageFragmentShader, sheetPointGLSL } from "./about-bust-sheet-shaders";
import { ABOUT_GAZE_LIMITS, type AboutGaze } from "./about-story-motion";

const vertexShader = `
  attribute vec3 aCenter;
  attribute vec3 aNormal;
  attribute vec3 aAppearance;
  uniform vec2 uBufferSize;
  uniform vec2 uPointer;
  uniform float uSide;
  uniform float uScatter;
  uniform float uDensity;
  #ifdef BLENDER_SHEET
    uniform float uSheetRadius;
    ${sheetPointGLSL}
  #endif
  varying vec2 vPixelOffset;
  varying float vRadius;
  varying float vInk;

  void main() {
    vec3 direction = normalize(normalMatrix * aNormal);
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(aCenter, 1.0);
    vec3 ndc = clip.xyz / clip.w;
    #ifdef BLENDER_SHEET
      if (!sheetPointVisible(ndc, aAppearance.y)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      float ink = sheetInk(direction, aAppearance.x, aAppearance.y);
      vRadius = uSide * uSheetRadius * (0.13 + 0.40 * sqrt(ink));
      vInk = 0.76 + 0.22 * min(1.0, ink * 1.8);
    #else
      float facing = smoothstep(-0.08, 0.36, direction.z);
      float light = max(0.0, dot(direction, normalize(vec3(-0.36, 0.49, 0.8))));
      float tone = sqrt(aAppearance.x);
      vInk = facing * mix(0.20, 0.95, tone) * mix(0.58, 1.0, light);
      vRadius = uSide * uDensity * mix(0.0013, 0.0031, tone);
    #endif

    // Work in screen space with the current model matrix, so releasing the
    // displacement always converges on the pose being drawn in this frame.
    vec2 delta = (ndc.xy - uPointer) * uBufferSize / (2.0 * uSide);
    float local = 1.0 - smoothstep(0.025, 0.20, length(delta));
    float seed = fract(sin(dot(aCenter, vec3(141.1, 67.3, 93.7)) + aAppearance.y) * 4375.7);
    vec2 jitter = vec2(cos(seed * 6.2832), sin(seed * 6.2832));
    vec2 pushDirection = delta + (jitter + 0.01) * 0.013;
    vec2 push = pushDirection / max(length(pushDirection), 0.0001) * (0.047 + seed * 0.046);
    vec2 shift = (push + jitter * 0.017) * local * uScatter * aAppearance.z * uSide;
    vInk *= 1.0 - local * uScatter * aAppearance.z * 0.22;

    vPixelOffset = position.xy * (vRadius + 0.5);
    clip.xy += (shift + vPixelOffset) * (2.0 / uBufferSize) * clip.w;
    gl_Position = clip;
  }
`;

function createSurfacePass(surface: AboutBustSurface, camera: THREE.OrthographicCamera) {
  const depthSide = 1536;
  const depthTexture = new THREE.DepthTexture(depthSide, depthSide, THREE.FloatType);
  const target = new THREE.WebGLRenderTarget(depthSide, depthSide, {
    depthTexture, format: THREE.RedFormat, stencilBuffer: false,
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(surface.positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(surface.indices, 1));
  const material = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const overscan = camera.clone();
  overscan.left *= 1.012;
  overscan.right *= 1.012;
  overscan.top *= 1.012;
  overscan.bottom *= 1.012;
  overscan.updateProjectionMatrix();
  let previous: AboutGaze | null = null;
  return {
    depthTexture,
    invalidate() { previous = null; },
    draw(renderer: THREE.WebGLRenderer, pose: AboutGaze) {
      if (pose === previous) return;
      mesh.rotation.set(pose.pitch, pose.yaw, pose.roll, "YXZ");
      renderer.setRenderTarget(target);
      renderer.clear(false, true, false);
      renderer.render(scene, overscan);
      renderer.setRenderTarget(null);
      previous = pose;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      target.dispose();
    },
  };
}

export function createAboutBustRenderer(canvas: HTMLCanvasElement, bust: AboutBust, surface: AboutBustSurface | null, screenGrid: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false });
  renderer.setClearColor(0x080808);
  renderer.autoClear = false;
  let shaderFailed = false;
  renderer.debug.onShaderError = () => { shaderFailed = true; };

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(
    [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3,
  ));
  geometry.setAttribute("aCenter", new THREE.InstancedBufferAttribute(bust.positions, 3));
  geometry.setAttribute("aNormal", new THREE.InstancedBufferAttribute(bust.normals, 3));
  geometry.setAttribute("aAppearance", new THREE.InstancedBufferAttribute(bust.appearance, 3));
  geometry.instanceCount = bust.positions.length / 3;

  const uniforms = {
    uBufferSize: { value: new THREE.Vector2(1, 1) },
    uPointer: { value: new THREE.Vector2() },
    uSide: { value: 1 },
    uScatter: { value: 0 },
    uDensity: { value: THREE.MathUtils.clamp((2800 / geometry.instanceCount) ** 0.37, 0.38, 1.35) },
    uSurfaceDepth: { value: null as THREE.DepthTexture | null },
    uDepthSpan: { value: ABOUT_BLENDER_CAMERA.far - ABOUT_BLENDER_CAMERA.near },
    uSheetRadius: { value: 0.00255 / ABOUT_BLENDER_CAMERA.span },
    uInkColor: { value: surface ? new THREE.Color("#f4f3ee") : new THREE.Color(0.86, 0.86, 0.86) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader: dotCoverageFragmentShader, transparent: true, depthWrite: false,
    defines: surface ? { BLENDER_SHEET: 1 } : {},
  });
  const cloud = new THREE.Mesh(geometry, material);
  cloud.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(cloud);

  const { min, max } = bust.bounds;
  const [centerX, centerY, centerZ] = min.map((value, axis) => (value + max[axis]) / 2);
  const [limitX, limitY, limitZ] = min.map((value, axis) => Math.max(Math.abs(value), Math.abs(max[axis])));
  const sinYaw = Math.sin(ABOUT_GAZE_LIMITS.yaw);
  const sinPitch = Math.sin(ABOUT_GAZE_LIMITS.pitch);
  const cosYawLoss = 1 - Math.cos(ABOUT_GAZE_LIMITS.yaw);
  const cosPitchLoss = 1 - Math.cos(ABOUT_GAZE_LIMITS.pitch);
  let halfWidth = 0;
  let halfHeight = 0;
  // Bound each point's excursion around the pivot. Empty corners of the
  // exported box would otherwise dominate the framing on small screens.
  for (let index = 0; index < bust.positions.length; index += 3) {
    const x = bust.positions[index];
    const y = bust.positions[index + 1];
    const z = bust.positions[index + 2];
    const pitchDepth = Math.abs(z) + Math.abs(y) * sinPitch;
    halfWidth = Math.max(halfWidth, Math.abs(x - centerX) + Math.abs(x) * cosYawLoss + pitchDepth * sinYaw);
    halfHeight = Math.max(halfHeight, Math.abs(y - centerY) + Math.abs(y) * cosPitchLoss + Math.abs(z) * sinPitch);
  }
  const distance = Math.max(Math.hypot(limitX, limitY, limitZ) * 4, 0.5);
  const { span, y, z, near, far } = ABOUT_BLENDER_CAMERA;
  const halfSpan = span / 2;
  const camera = surface
    ? new THREE.OrthographicCamera(-halfSpan, halfSpan, halfSpan, -halfSpan, near, far)
    : new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 2 * distance);
  if (surface) camera.position.set(0, y, z);
  else camera.position.set(centerX, centerY, centerZ + distance);
  const depth = surface && createSurfacePass(surface, camera);
  if (depth) uniforms.uSurfaceDepth.value = depth.depthTexture;
  const grid = depth && screenGrid ? createAboutScreenGrid(bust, uniforms) : null;
  const drawingSize = new THREE.Vector2();
  const square = new THREE.Vector4();

  return {
    resize(width: number, height: number, devicePixelRatio: number) {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      renderer.setDrawingBufferSize(width, height, ratio);
      renderer.getDrawingBufferSize(drawingSize);
      const side = Math.min(drawingSize.x, drawingSize.y);
      uniforms.uSide.value = side;
      if (depth) {
        const x = Math.floor((drawingSize.x - side) / 2) / ratio;
        const y = Math.floor((drawingSize.y - side) / 2) / ratio;
        square.set(x, y, side / ratio, side / ratio);
        uniforms.uBufferSize.value.setScalar(side);
        const sheetScale = Math.min(width, height) <= 300 ? 1.05 : 1;
        // Match the SVG sheet's disk coverage at its two native review sizes.
        const coverageScale = THREE.MathUtils.lerp(0.96, 0.981, THREE.MathUtils.clamp((side - 300) / 300, 0, 1));
        uniforms.uSheetRadius.value = 0.00255 / span * sheetScale * coverageScale;
        depth.invalidate();
        grid?.invalidate();
        return;
      }
      const aspect = width / height;
      const frameHeight = Math.max(halfHeight, halfWidth / aspect) * 1.13;
      camera.top = frameHeight;
      camera.bottom = -frameHeight;
      camera.left = -frameHeight * aspect;
      camera.right = frameHeight * aspect;
      camera.updateProjectionMatrix();
      uniforms.uBufferSize.value.copy(drawingSize);
    },
    draw(gaze: AboutGaze, pointerX: number, pointerY: number, scatter: number) {
      cloud.rotation.set(gaze.pitch, gaze.yaw, gaze.roll, "YXZ");
      uniforms.uPointer.value.set(pointerX, pointerY);
      uniforms.uScatter.value = scatter;
      if (depth) {
        depth.draw(renderer, gaze);
        grid?.update(renderer, camera, gaze);
        uniforms.uPointer.value.multiply(drawingSize).divideScalar(uniforms.uSide.value);
        // The depth target uses linear output. Restore the display-space clear color.
        renderer.setClearColor(0x080808);
      }
      renderer.setScissorTest(false);
      renderer.state.buffers.color.setMask(true);
      renderer.clear(true, true, false);
      if (depth) {
        renderer.setViewport(square);
        renderer.setScissor(square);
        renderer.setScissorTest(true);
      }
      renderer.render(grid?.scene ?? scene, camera);
      if (shaderFailed) throw new Error("Unable to compile the About bust shader");
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      grid?.dispose();
      if (depth) depth.dispose();
      renderer.dispose();
      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
}
