export const sheetPointGLSL = `
  uniform sampler2D uSurfaceDepth;
  uniform float uDepthSpan;

  float sheetDepth(vec2 ndc) {
    return texture2D(uSurfaceDepth, 0.5 + ndc * (0.5 / 1.012)).r;
  }

  bool sheetPointVisible(vec3 ndc, float region) {
    float surface = sheetDepth(ndc.xy);
    float gap = (ndc.z * 0.5 + 0.5 - surface) * uDepthSpan;
    bool hair = region == 10.0 || region == 11.0;
    return surface < 1.0 && gap <= (hair ? 0.00165 : 0.00088);
  }

  float sheetInk(vec3 direction, float tone, float region) {
    float key = max(0.0, dot(direction, normalize(vec3(-0.36, 0.50, 0.79))));
    float ink = min(1.0, (0.11 + 1.06 * tone) * (0.63 + 0.53 * key));
    if (region == 10.0 || region == 11.0) return ink * 0.82;
    if (region == 13.0 || region == 14.0) return ink * 0.75;
    return ink;
  }
`;

export const dotCoverageFragmentShader = `
  uniform vec3 uInkColor;
  varying vec2 vPixelOffset;
  varying float vRadius;
  varying float vInk;

  float overlap(float pixelLow, float pixelHigh, float low, float high) {
    return max(0.0, min(pixelHigh, high) - max(pixelLow, low));
  }

  void main() {
    if (vInk < 0.004) discard;
    vec2 low = vPixelOffset - 0.5;
    vec2 high = vPixelOffset + 0.5;
    float r = vRadius;
    // As in Hero, integrate a disk approximation over the pixel for small dots.
    float coverage = 0.0;
    if (r < 1.5) {
      float middle = overlap(low.y, high.y, -0.5 * r, 0.5 * r)
        * overlap(low.x, high.x, -0.9566 * r, 0.9566 * r);
      float outer = overlap(low.y, high.y, -r, -0.5 * r) + overlap(low.y, high.y, 0.5 * r, r);
      coverage = middle + outer * overlap(low.x, high.x, -0.6142 * r, 0.6142 * r);
    }
    if (r > 1.0) {
      float disk = 1.0 - smoothstep(r - 0.5, r + 0.5, length(vPixelOffset));
      coverage = mix(coverage, disk, smoothstep(1.0, 1.5, r));
    }
    if (coverage <= 0.0) discard;
    gl_FragColor = vec4(uInkColor, coverage * vInk);
    #include <colorspace_fragment>
  }
`;
