import * as THREE from "three";

type CreateHeroRenderResourcesOptions = {
  canvas: HTMLCanvasElement;
  positions: Float32Array;
  diameters: Float32Array;
  initialSlotCount: number;
  backgroundColor: string;
  dotColor: string;
  cameraHeight: number;
};

export type HeroRenderResources = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  material: THREE.ShaderMaterial;
  positionAttribute: THREE.InstancedBufferAttribute;
  diameterAttribute: THREE.InstancedBufferAttribute;
  drawingBufferSize: THREE.Vector2;
  currentBackground: THREE.Color;
  currentDotColor: THREE.Color;
  setSlotCount(count: number): void;
  dispose(): void;
};

export function createHeroRenderResources({
  canvas,
  positions,
  diameters,
  initialSlotCount,
  backgroundColor,
  dotColor,
  cameraHeight,
}: CreateHeroRenderResourcesOptions): HeroRenderResources {
  const geometry = new THREE.InstancedBufferGeometry();

  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0],
      3,
    ),
  );

  const positionAttribute = new THREE.InstancedBufferAttribute(positions, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("aCenter", positionAttribute);

  const diameterAttribute = new THREE.InstancedBufferAttribute(diameters, 1);
  diameterAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("aDiameter", diameterAttribute);

  geometry.instanceCount = initialSlotCount;

  const currentDotColor = new THREE.Color(dotColor);
  const currentBackground = new THREE.Color(backgroundColor);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uPixelsPerSourcePixel: { value: 0 },
      uBufferSize: { value: new THREE.Vector2() },
      uDotColor: { value: currentDotColor },
    },
    vertexShader: `
      attribute vec3 aCenter;
      attribute float aDiameter;
      uniform float uPixelsPerSourcePixel;
      uniform vec2 uBufferSize;
      varying vec2 vPixelOffset;
      varying float vRadius;

      void main() {
        vRadius = aDiameter * uPixelsPerSourcePixel * 0.5;
        vPixelOffset = position.xy * (vRadius + 0.5);
        vec4 center =
          projectionMatrix * modelViewMatrix * vec4(aCenter, 1.0);
        center.xy += vPixelOffset * (2.0 / uBufferSize) * center.w;
        gl_Position = center;
      }
    `,
    fragmentShader: `
      uniform vec3 uDotColor;
      varying vec2 vPixelOffset;
      varying float vRadius;

      float overlap(
        float pixelLow,
        float pixelHigh,
        float low,
        float high
      ) {
        return max(
          0.0,
          min(pixelHigh, high) - max(pixelLow, low)
        );
      }

      void main() {
        // Preserve the disk area for subpixel dots.
        vec2 low = vPixelOffset - 0.5;
        vec2 high = vPixelOffset + 0.5;
        float r = vRadius;
        float alpha = 0.0;

        if (r < 1.5) {
          float middle =
            overlap(low.y, high.y, -0.5 * r, 0.5 * r)
            * overlap(low.x, high.x, -0.9566 * r, 0.9566 * r);

          float outer =
            overlap(low.y, high.y, -r, -0.5 * r)
            + overlap(low.y, high.y, 0.5 * r, r);

          alpha =
            middle
            + outer * overlap(
                low.x, high.x, -0.6142 * r, 0.6142 * r
              );
        }

        if (r > 1.0) {
          float roundAlpha =
            1.0 - smoothstep(
              r - 0.5,
              r + 0.5,
              length(vPixelOffset)
            );

          alpha = mix(
            alpha,
            roundAlpha,
            smoothstep(1.0, 1.5, r)
          );
        }

        if (alpha <= 0.0) discard;

        gl_FragColor = vec4(uDotColor, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  let rendererForCleanup: THREE.WebGLRenderer | null = null;

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
    });

    rendererForCleanup = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    scene.background = currentBackground;

    const portrait = new THREE.Mesh(geometry, material);
    portrait.frustumCulled = false;
    scene.add(portrait);

    const halfCameraHeight = cameraHeight / 2;

    const camera = new THREE.OrthographicCamera(
      -halfCameraHeight,
      halfCameraHeight,
      halfCameraHeight,
      -halfCameraHeight,
      0.1,
      10,
    );

    camera.position.set(0, 0, 5);

    let disposed = false;

    return {
      renderer,
      scene,
      camera,
      material,
      positionAttribute,
      diameterAttribute,
      drawingBufferSize: new THREE.Vector2(),
      currentBackground,
      currentDotColor,
      setSlotCount(count) {
        geometry.instanceCount = count;
      },

      dispose() {
        if (disposed) return;
        disposed = true;

        geometry.dispose();
        material.dispose();
        renderer.dispose();
      },
    };
  } catch (error: unknown) {
    geometry.dispose();
    material.dispose();
    rendererForCleanup?.dispose();
    throw error;
  }
}
