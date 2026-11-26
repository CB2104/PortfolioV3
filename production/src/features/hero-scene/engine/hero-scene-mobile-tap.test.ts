import { describe, expect, it, vi } from "vitest";
import {
  HERO_TAP_HAPTIC_DURATION_MS,
  isHeroTouchTap,
  vibrateHeroTap,
  type HeroTouchContact,
} from "./hero-scene-mobile-tap";

const start: HeroTouchContact = {
  pointerId: 1,
  x: 100,
  y: 200,
  timestamp: 1000,
};

describe("hero mobile tap", () => {
  it("reconoce un tap breve con movimiento pequeño", () => {
    expect(isHeroTouchTap(start, { ...start, x: 106, timestamp: 1120 })).toBe(true);
  });

  it("descarta un desplazamiento que podría ser scroll", () => {
    expect(isHeroTouchTap(start, { ...start, y: 240, timestamp: 1120 })).toBe(false);
  });

  it("descarta una pulsación prolongada", () => {
    expect(isHeroTouchTap(start, { ...start, timestamp: 1500 })).toBe(false);
  });

  it("descarta un pointerId distinto", () => {
    expect(isHeroTouchTap(start, { ...start, pointerId: 2, timestamp: 1100 })).toBe(false);
  });

  it("rechaza timestamps invertidos", () => {
    expect(isHeroTouchTap(start, { ...start, timestamp: 900 })).toBe(false);
  });
});

describe("hero haptics", () => {
  it("vibra una sola vez con un pulso corto si el dispositivo lo permite", () => {
    const vibrate = vi.fn(() => true);
    expect(vibrateHeroTap(false, { vibrate })).toBe(true);
    expect(vibrate).toHaveBeenCalledExactlyOnceWith(HERO_TAP_HAPTIC_DURATION_MS);
  });

  it("omite hápticos si reduced motion está activo", () => {
    const vibrate = vi.fn(() => true);
    expect(vibrateHeroTap(true, { vibrate })).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("no falla en navegadores sin Vibration API", () => {
    expect(vibrateHeroTap(false, {})).toBe(false);
  });

  it("no propaga errores del dispositivo", () => {
    const vibrate = vi.fn((): boolean => {
      throw new Error("vibration unavailable");
    });
    expect(vibrateHeroTap(false, { vibrate })).toBe(false);
  });
});
