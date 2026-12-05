import { describe, it, expect } from 'vitest';
import { altitudeFromDisplayRadius, displayRadius } from './displayRadius';

describe('displayRadius', () => {
  it('is 1 on the surface and 1.328 at the ISS altitude (same as the marker today)', () => {
    expect(displayRadius(0)).toBe(1);
    expect(displayRadius(418.01742960966)).toBeCloseTo(1.328, 3);
  });

  it('is continuous at 2,000 km', () => {
    expect(Math.abs(displayRadius(2000.1) - displayRadius(1999.9))).toBeLessThan(0.001);
  });

  it('is strictly increasing from 0 to 40,000 km', () => {
    let prev = displayRadius(0);
    for (let alt = 100; alt <= 40_000; alt += 100) {
      const r = displayRadius(alt);
      expect(r).toBeGreaterThan(prev);
      prev = r;
    }
  });

  it('keeps GPS (20,200 km) and geostationary (35,786 km) within radius 8', () => {
    expect(displayRadius(20_200)).toBeLessThan(8);
    expect(displayRadius(35_786)).toBeLessThan(8);
  });

  it('keeps the real order: the ISS below the Fengyun-1C debris cloud (about 850 km)', () => {
    expect(displayRadius(418)).toBeLessThan(displayRadius(850));
  });
});

describe('altitudeFromDisplayRadius (F021)', () => {
  it('turns a drawn radius back into km below the 2,000 km knee', () => {
    expect(Math.abs(altitudeFromDisplayRadius(1.329619) - 420)).toBeLessThan(0.5);
    expect(Math.abs(altitudeFromDisplayRadius(1.5) - 637.1)).toBeLessThan(0.5);
  });
  it('works above the knee', () => {
    expect(Math.abs(altitudeFromDisplayRadius(3) - 2576)).toBeLessThan(1);
  });
  it('is 0 at or below the surface', () => {
    expect(altitudeFromDisplayRadius(0.9)).toBe(0);
  });
});
