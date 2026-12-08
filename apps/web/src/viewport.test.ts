import { describe, it, expect } from 'vitest';
import { DEFAULT_LAYERS, type Layers } from './layers';
import {
  HEAVY_LAYERS,
  defaultCameraDistance,
  effectiveLayers,
  isCompact,
  loadCompactLayers,
  pixelRatioFor,
  saveCompactLayers,
  toggleCompactLayer,
} from './viewport';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

const allOn: Layers = { iss: true, astronauts: true, orbits: true, earthSkin: true, dayNight: true, spacewalk: true, debris: true, satellites: true, sky: true, altitude: true, timeZones: true };

describe('isCompact', () => {
  it.each([
    [440, 956], // iPhone 16/17/18 Pro Max
    [402, 874], // iPhone 17 / 18 Pro
    [375, 667], // iPhone SE
    [360, 780], // Galaxy S base
    [448, 997], // Pixel Pro XL
    [956, 440], // Pro Max landscape
    [997, 448], // Pixel Pro XL landscape
  ])('is true for a phone at %i x %i', (w, h) => {
    expect(isCompact(w, h)).toBe(true);
  });
  it('is false for a desktop and an iPad in portrait', () => {
    expect(isCompact(1440, 900)).toBe(false);
    expect(isCompact(768, 1024)).toBe(false);
  });
  it('uses 640 px wide and 500 px tall as inclusive edges', () => {
    expect(isCompact(640, 900)).toBe(true);
    expect(isCompact(641, 900)).toBe(false);
    expect(isCompact(1024, 500)).toBe(true);
    expect(isCompact(1024, 501)).toBe(false);
  });
});

describe('heavy layers in compact mode', () => {
  it('HEAVY_LAYERS is exactly debris, satellites and sky', () => {
    expect([...HEAVY_LAYERS].sort()).toEqual(['debris', 'satellites', 'sky']);
  });
  it('leaves the layers unchanged outside compact mode', () => {
    expect(effectiveLayers(allOn, false, new Set())).toEqual(allOn);
  });
  it('turns the heavy layers off in compact mode without changing the input', () => {
    expect(effectiveLayers(allOn, true, new Set())).toEqual({
      iss: true, astronauts: true, orbits: true, earthSkin: true, dayNight: true, spacewalk: true, debris: false, satellites: false, sky: false, altitude: true, timeZones: true,
    });
    expect(allOn.debris).toBe(true);
  });
  it('turns on only the heavy layers the user chose in compact mode', () => {
    const out = effectiveLayers(allOn, true, new Set(['satellites'] as const));
    expect([out.debris, out.satellites, out.sky]).toEqual([false, true, false]);
  });
  it('a compact choice wins even when the desktop choice is off', () => {
    expect(effectiveLayers(DEFAULT_LAYERS, true, new Set(['sky'] as const)).sky).toBe(true);
  });
});

describe('toggleCompactLayer', () => {
  it('adds and removes a heavy layer, returning a new set', () => {
    const empty = new Set<never>();
    const once = toggleCompactLayer(empty, 'debris');
    expect([...once]).toEqual(['debris']);
    expect(empty.size).toBe(0);
    expect([...toggleCompactLayer(once, 'debris')]).toEqual([]);
  });
  it('ignores a layer that is not heavy', () => {
    expect([...toggleCompactLayer(new Set(), 'iss')]).toEqual([]);
  });
});

describe('compact layer storage', () => {
  it('round-trips the compact choices', () => {
    const s = memoryStorage();
    saveCompactLayers(new Set(['satellites', 'sky'] as const), s);
    expect([...loadCompactLayers(s)].sort()).toEqual(['satellites', 'sky']);
  });
  it('loads an empty set for missing, invalid or unknown data', () => {
    const s = memoryStorage();
    expect(loadCompactLayers(s).size).toBe(0);
    s.setItem('iss-tracker.compactLayers', '{not json');
    expect(loadCompactLayers(s).size).toBe(0);
    s.setItem('iss-tracker.compactLayers', '["iss","bogus"]');
    expect(loadCompactLayers(s).size).toBe(0);
  });
});

describe('defaultCameraDistance', () => {
  it('keeps the current default on a wide screen', () => {
    expect(defaultCameraDistance(16 / 9)).toBeCloseTo(4.123, 2);
  });
  it('backs off so the globe fits a portrait phone', () => {
    expect(Math.abs(defaultCameraDistance(440 / 956) - 6.14)).toBeLessThan(0.02);
    expect(Math.abs(defaultCameraDistance(360 / 780) - 6.12)).toBeLessThan(0.02);
    expect(Math.abs(defaultCameraDistance(375 / 667) - 5.07)).toBeLessThan(0.02);
  });
  it('is clamped to the maximum distance', () => {
    expect(defaultCameraDistance(0.05)).toBe(10);
  });
});

describe('pixelRatioFor', () => {
  it('caps at 1.5 in compact mode and 2 otherwise', () => {
    expect(pixelRatioFor(3, true)).toBe(1.5);
    expect(pixelRatioFor(3.5, false)).toBe(2);
    expect(pixelRatioFor(1, true)).toBe(1);
  });
});
