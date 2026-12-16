import * as THREE from "three";
import type { AboutBust } from "./about-bust-asset";
import { dotCoverageFragmentShader, sheetPointGLSL } from "./about-bust-sheet-shaders";
import type { AboutGaze } from "./about-story-motion";

const GRID_SIDE = 159;

const sampleVertex = `
  attribute vec3 aAppearance;
  varying float vSourceInk;
  ${sheetPointGLSL}

  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    if (!sheetPointVisible(clip.xyz / clip.w, aAppearance.y)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 1.0;
      return;
    }
    vSourceInk = sheetInk(normalize(normalMatrix * normal), aAppearance.x, aAppearance.y);
    gl_Position = clip;
    gl_PointSize = 4.0;
  }
`;

const sampleFragment = `
  varying float vSourceInk;

  void main() {
    vec2 delta = gl_PointCoord * 2.0 - 1.0;
    float radiusSquared = dot(delta, delta);
    float contribution = exp(-4.5 * radiusSquared) * (1.0 - smoothstep(0.68, 1.0, radiusSquared));
    gl_FragColor = vec4(vSourceInk * contribution, contribution, 0.0, contribution);
  }
`;

const gridVertex = `
  attribute vec2 aCell;
  uniform sampler2D uToneGrid;
  uniform float uSide;
  uniform float uSheetRadius;
  varying vec2 vPixelOffset;
  varying float vRadius;
  varying float vInk;
  ${sheetPointGLSL}

  void main() {
    vec2 ndc = aCell * 2.0 - 1.0;
    vec2 mass = texture2D(uToneGrid, aCell).rg;
    if (mass.y < 0.035 || sheetDepth(ndc) == 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float ink = clamp(mass.x / mass.y, 0.0, 1.0);
    float support = smoothstep(0.035, 0.55, mass.y);
    vRadius = uSide * uSheetRadius * (0.13 + 0.40 * sqrt(ink)) * support;
    vInk = 0.76 + 0.22 * min(1.0, ink * 1.8);
    vPixelOffset = position.xy * (vRadius + 0.5);
    gl_Position = vec4(ndc + vPixelOffset * (2.0 / uSide), 0.0, 1.0);
  }
`;

type GridUniforms = {
  uSurfaceDepth: { value: THREE.DepthTexture | null };
  uDepthSpan: { value: number };
  uSide: { value: number };
  uSheetRadius: { value: number };
  uInkColor: { value: THREE.Color };
};

/** Review only. Reproject visible sample luminance, then draw a fixed screen grid. */
export function createAboutScreenGrid(bust: AboutBust, uniforms: GridUniforms) {
  const gridTarget = new THREE.WebGLRenderTarget(GRID_SIDE, GRID_SIDE, {
    type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false,
    magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter,
  });
  const samplesGeometry = new THREE.BufferGeometry();
  samplesGeometry.setAttribute("position", new THREE.BufferAttribute(bust.positions, 3));
  samplesGeometry.setAttribute("normal", new THREE.BufferAttribute(bust.normals, 3));
  samplesGeometry.setAttribute("aAppearance", new THREE.BufferAttribute(bust.appearance, 3));
  const samplesMaterial = new THREE.ShaderMaterial({
    uniforms, vertexShader: sampleVertex, fragmentShader: sampleFragment,
    depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const samples = new THREE.Points(samplesGeometry, samplesMaterial);
  samples.frustumCulled = false;
  const sampleScene = new THREE.Scene();
  sampleScene.add(samples);

  const cells = new Float32Array(GRID_SIDE * GRID_SIDE * 2);
  for (let index = 0; index < GRID_SIDE * GRID_SIDE; index++) {
    cells[2 * index] = (index % GRID_SIDE + 0.5) / GRID_SIDE;
    cells[2 * index + 1] = (Math.floor(index / GRID_SIDE) + 0.5) / GRID_SIDE;
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(
    [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3,
  ));
  geometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
  geometry.instanceCount = GRID_SIDE * GRID_SIDE;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uToneGrid: { value: gridTarget.texture } },
    vertexShader: gridVertex, fragmentShader: dotCoverageFragmentShader,
    transparent: true, depthTest: false, depthWrite: false,
  });
  const screenDots = new THREE.Mesh(geometry, material);
  screenDots.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(screenDots);
  let previous: AboutGaze | null = null;

  return {
    scene,
    invalidate() { previous = null; },
    update(renderer: THREE.WebGLRenderer, camera: THREE.Camera, pose: AboutGaze) {
      if (previous === pose) return;
      samples.rotation.set(pose.pitch, pose.yaw, pose.roll, "YXZ");
      renderer.setRenderTarget(gridTarget);
      renderer.setClearColor(0, 0);
      renderer.state.buffers.color.setMask(true);
      renderer.clear(true, false, false);
      renderer.render(sampleScene, camera);
      renderer.setRenderTarget(null);
      previous = pose;
    },
    dispose() {
      samplesGeometry.dispose();
      samplesMaterial.dispose();
      geometry.dispose();
      material.dispose();
      gridTarget.dispose();
    },
  };
}
