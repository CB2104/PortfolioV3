import * as THREE from "three";
import type { PortraitFrame } from "./about-portrait-motion";

const vertexShader = `
  attribute float pointSize;
  attribute float confidence;
  uniform float imageSide;
  uniform float depthScale;
  uniform vec2 clipToImage;
  uniform vec2 pointer;
  uniform float pointerStrength;
  uniform float focus;
  uniform vec3 phases;
  uniform vec3 weights;
  varying float tone;

  void main() {
    vec2 uv = position.xy;
    vec3 local = vec3(uv.x - 0.5, 0.5 - uv.y, position.z);
    float trust = mix(0.35, 1.0, confidence);

    vec2 radial = local.xy - vec2(0.020, 0.085);
    float radius = length(radial);
    float ring = (radius - mix(-0.06, 0.67, phases.x)) / 0.077;
    float wave = exp(-ring * ring) * weights.x * trust;
    local.xy += radial / max(radius, 0.001) * wave * 0.026;
    local.z += wave * 0.030;

    float diagonal = dot(uv, vec2(0.63, 0.37));
    float band = (diagonal - mix(0.12, 0.91, phases.y)) / 0.085;
    float sweep = exp(-band * band) * weights.y * trust;
    local.xy += vec2(0.63, 0.37) * sweep * 0.021;
    local.z += sweep * 0.022;

    vec2 torso = (uv - vec2(0.51, 0.85)) / vec2(0.36, 0.20);
    float region = (1.0 - smoothstep(0.25, 1.12, length(torso))) * smoothstep(0.73, 0.83, uv.y);
    vec2 cell = floor(uv * 43.0);
    float angle = fract(dot(cell, vec2(0.754877666, 0.569840296))) * 6.283185;
    float separation = region * weights.z * trust;
    local.xy += vec2(cos(angle), sin(angle)) * separation * 0.022;
    local.z += separation * 0.023;
    local.z *= depthScale;

    vec4 projected = projectionMatrix * modelViewMatrix * vec4(local, 1.0);
    vec2 delta = projected.xy / projected.w * clipToImage * 0.5 - pointer;
    float distanceToPointer = length(delta);
    float repel = max(0.0, 1.0 - distanceToPointer / 0.14);
    vec2 push = delta / max(distanceToPointer, 0.001) * repel * repel * pointerStrength * trust * 0.047;
    projected.xy += push * (2.0 * projected.w) / clipToImage;
    gl_Position = projected;
    gl_PointSize = max(1.0, pointSize * imageSide * 1.22);

    vec2 attention = (uv - vec2(0.61, 0.415)) / vec2(0.28, 0.18);
    tone = clamp(1.0 - 0.18 * focus * (1.0 - exp(-dot(attention, attention)))
      + 0.095 * wave + 0.15 * sweep + 0.07 * separation, 0.0, 1.07);
  }
`;

const fragmentShader = `
  varying float tone;
  void main() {
    float radius = length(gl_PointCoord - vec2(0.5));
    float alpha = 1.0 - smoothstep(0.42, 0.5, radius);
    if (alpha <= 0.0) discard;
    gl_FragColor = vec4(vec3(0.933 * tone), alpha);
  }
`;

type PortraitData = {
  size: number;
  points: [x: number, y: number, z: number, diameter: number, confidence: number][];
};

function readPoints(value: unknown): PortraitData {
  const data = value as Partial<PortraitData> | null;
  if (data?.size !== 1254 || !Array.isArray(data.points) || data.points.length !== 11234
    || data.points.some(point => !Array.isArray(point) || point.length !== 5 || !point.every(Number.isFinite))) {
    throw new Error("Invalid About portrait data");
  }
  return { size: data.size, points: data.points };
}

export function createAboutPortraitRenderer(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, payload: unknown) {
  const { size, points } = readPoints(payload);
  const positions = new Float32Array(points.length * 3);
  const diameters = new Float32Array(points.length);
  const confidence = new Float32Array(points.length);
  points.forEach(([x, y, z, d, c], index) => {
    positions.set([x / size, y / size, z], index * 3);
    diameters[index] = d / size;
    confidence[index] = c;
  });

  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  let shaderFailed = false;
  renderer.debug.onShaderError = () => { shaderFailed = true; };
  renderer.setClearColor(0x080808);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("pointSize", new THREE.BufferAttribute(diameters, 1));
  geometry.setAttribute("confidence", new THREE.BufferAttribute(confidence, 1));
  const uniforms = {
    imageSide: { value: 1 },
    depthScale: { value: 1 },
    clipToImage: { value: new THREE.Vector2(1, 1) },
    pointer: { value: new THREE.Vector2() },
    pointerStrength: { value: 0 },
    focus: { value: 0 },
    phases: { value: new THREE.Vector3() },
    weights: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false });
  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(cloud);
  const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 5);
  camera.position.z = 2;
  let physicalSide = 1;

  return {
    resize(width: number, height: number, devicePixelRatio: number) {
      const side = Math.min(width, height);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      physicalSide = side * dpr;
      const x = width / side;
      const y = height / side;
      uniforms.clipToImage.value.set(x, y);
      camera.left = -x / 2;
      camera.right = x / 2;
      camera.top = y / 2;
      camera.bottom = -y / 2;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
    },
    draw(frame: PortraitFrame, pointerX = 0, pointerY = 0, pointerStrength = 0, depth = 1) {
      const { pose, effects } = frame;
      cloud.rotation.y = THREE.MathUtils.degToRad(pose.yaw);
      cloud.scale.setScalar(pose.scale);
      cloud.position.set(pose.x, pose.y, 0);
      uniforms.imageSide.value = physicalSide * pose.scale;
      uniforms.pointer.value.set(pointerX, pointerY);
      uniforms.pointerStrength.value = pointerStrength;
      uniforms.depthScale.value = depth;
      uniforms.focus.value = pose.focus;
      uniforms.phases.value.set(effects[0].phase, effects[1].phase, effects[2].phase);
      uniforms.weights.value.set(effects[0].weight, effects[1].weight, effects[2].weight);
      renderer.render(scene, camera);
      if (shaderFailed) throw new Error("Unable to compile the About portrait shader");
      return { calls: renderer.info.render.calls, points: renderer.info.render.points };
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      // A Strict Mode remount can reuse the same connected canvas.
      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
}
