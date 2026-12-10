import { describe, expect, it } from "vitest";
import { getPreloaderGrid } from "./preloader-grid";

describe("preloader grid", () => {
  for (const [width, height] of [[320, 844], [390, 844], [844, 390], [1025, 200], [1920, 1080], [3440, 1440], [256, 1200]]) {
    it(`covers ${width} x ${height} with centered, visible stops`, () => {
      const { columns, rows, tileSize } = getPreloaderGrid(width, height);
      expect(columns % 2).toBe(1);
      expect(rows % 2).toBe(1);
      expect(columns * tileSize).toBeGreaterThanOrEqual(width);
      expect(rows * tileSize).toBeGreaterThanOrEqual(height);
      expect((width > 1024 ? 9 : 5) * tileSize).toBeLessThanOrEqual(width + 0.001);
    });
  }
});
