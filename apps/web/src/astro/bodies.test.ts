import { describe, it, expect } from 'vitest';
import { moonRaDec } from './moon';
import { planetRaDec, PLANETS } from './planets';
import { skyBodies } from './sky';
import { subsolarPoint } from '../sun';

// NASA JPL Horizons, geocentric apparent RA/Dec (degrees), 2026-12-04 12:00 UTC.
const DATE = new Date('2026-12-04T12:00:00Z');
const HORIZONS: Record<string, [ra: number, dec: number]> = {
  Moon: [198.07309, -12.2592],
  Mercury: [235.19843, -18.42528],
  Venus: [208.67812, -9.74217],
  Mars: [156.02118, 12.57769],
  Jupiter: [149.4079, 13.31117],
  Saturn: [8.33401, 0.79718],
  Uranus: [61.31817, 20.67384],
  Neptune: [2.05386, -0.63158],
};

/** Angle between two sky directions, in degrees. */
function separation([ra1, d1]: [number, number], [ra2, d2]: [number, number]): number {
  const r = Math.PI / 180;
  const c = Math.sin(d1 * r) * Math.sin(d2 * r) + Math.cos(d1 * r) * Math.cos(d2 * r) * Math.cos((ra1 - ra2) * r);
  return Math.acos(Math.min(1, Math.max(-1, c))) / r;
}

describe('Moon', () => {
  it('is within 0.5 degrees of Horizons', () => {
    const m = moonRaDec(DATE);
    expect(separation([m.ra, m.dec], HORIZONS.Moon!)).toBeLessThan(0.5);
  });
});

describe('planets', () => {
  it('lists Mercury to Neptune', () => {
    expect(PLANETS).toEqual(['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']);
  });
  for (const name of ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'] as const) {
    it(`${name} is within 1 degree of Horizons`, () => {
      const p = planetRaDec(name, DATE);
      expect(separation([p.ra, p.dec], HORIZONS[name]!)).toBeLessThan(1);
    });
  }
});

describe('skyBodies', () => {
  it('returns the Sun, the Moon and seven planets', () => {
    expect(skyBodies(DATE).map((b) => b.name)).toEqual(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']);
  });
  it("places the Sun at the subsolar point, matching the day/night lighting", () => {
    const sun = skyBodies(DATE)[0]!;
    const ref = subsolarPoint(DATE);
    expect(sun.lat).toBe(ref.lat);
    expect(sun.lon).toBe(ref.lon);
  });
});
