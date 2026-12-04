import { describe, it, expect } from 'vitest';
import { gmstDegrees, raDecToSubPoint } from './subPoint';

describe('gmstDegrees', () => {
  it('is 280.46 degrees at J2000.0 (2000-01-01 12:00 UTC)', () => {
    expect(gmstDegrees(new Date('2000-01-01T12:00:00Z'))).toBeCloseTo(280.46, 2);
  });
});

describe('raDecToSubPoint', () => {
  const date = new Date('2026-12-04T12:00:00Z');
  it('puts a body at RA = GMST, Dec 0 over lat 0, lon 0', () => {
    const p = raDecToSubPoint(gmstDegrees(date), 0, date);
    expect(p.lat).toBeCloseTo(0, 9);
    expect(Math.abs(p.lon)).toBeLessThan(1e-9);
  });
  it('uses the declination as the latitude', () => {
    expect(raDecToSubPoint(10, 23.44, date).lat).toBeCloseTo(23.44, 9);
  });
  it('keeps longitude in -180..180', () => {
    const p = raDecToSubPoint(gmstDegrees(date) + 270, 0, date);
    expect(p.lon).toBeCloseTo(-90, 9);
  });
});
