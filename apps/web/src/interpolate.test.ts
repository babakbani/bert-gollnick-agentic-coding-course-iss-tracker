import { describe, it, expect } from 'vitest';
import { easeInOut, lerpLatLon } from './interpolate';

describe('lerpLatLon', () => {
  it('interpolates halfway', () => {
    const p = lerpLatLon({ lat: 0, lon: 0 }, { lat: 10, lon: 20 }, 0.5);
    expect(p.lat).toBeCloseTo(5);
    expect(p.lon).toBeCloseTo(10);
  });

  it('takes the short way across the date line', () => {
    const p = lerpLatLon({ lat: 0, lon: 179 }, { lat: 0, lon: -179 }, 0.5);
    expect(Math.abs(p.lon)).toBeCloseTo(180);
  });

  it('keeps longitude within -180..180', () => {
    const p = lerpLatLon({ lat: 0, lon: 179 }, { lat: 0, lon: -179 }, 1);
    expect(p.lon).toBeCloseTo(-179);
  });
});

describe('easeInOut', () => {
  it('is 0 at 0, 0.5 at 0.5 and 1 at 1', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(1)).toBe(1);
  });

  it('clamps outside 0..1', () => {
    expect(easeInOut(-1)).toBe(0);
    expect(easeInOut(2)).toBe(1);
  });
});
