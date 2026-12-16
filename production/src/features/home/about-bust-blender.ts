import type { AboutGazes } from "./about-story-motion";

// Frames 24, 48 and 72 of about-bust-v1.blend. Radians in Three.js YXZ order.
const radians = Math.PI / 180;
export const ABOUT_BLENDER_GAZES: AboutGazes = [
  { yaw: -15 * radians, pitch: -11 * radians, roll: 4 * radians },
  { yaw: 17 * radians, pitch: -1 * radians, roll: -2 * radians },
  { yaw: -12 * radians, pitch: 13 * radians, roll: -4 * radians },
];

export const ABOUT_BLENDER_CAMERA = { span: 0.405, y: 0.112, z: 1.8, near: 0.1, far: 1000 } as const;

export type AboutBustSurface = Readonly<{ positions: Float32Array; indices: Uint32Array }>;

/** ABS1, little-endian counts, XYZ int16 in 10 μm steps, then aligned uint32 indices. */
export function decodeAboutBustSurface(data: ArrayBuffer): AboutBustSurface {
  const headerSize = 12;
  if (data.byteLength < headerSize) throw new Error("Truncated About bust surface");
  const header = new DataView(data);
  const count = header.getUint32(4, true);
  const indexCount = header.getUint32(8, true);
  const vertexBytes = count * 6;
  const indexOffset = headerSize + vertexBytes + (vertexBytes % 4);
  if (header.getUint32(0, true) !== 0x31534241 || !count || !indexCount || indexCount % 3 !== 0 ||
      data.byteLength !== indexOffset + indexCount * 4) {
    throw new Error("Invalid About bust surface");
  }
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < positions.length; i++) positions[i] = header.getInt16(headerSize + i * 2, true) * 0.00001;
  const indices = new Uint32Array(indexCount);
  for (let i = 0; i < indexCount; i++) {
    const index = header.getUint32(indexOffset + i * 4, true);
    if (index >= count) throw new Error("Invalid About bust triangle index");
    indices[i] = index;
  }
  return { positions, indices };
}
