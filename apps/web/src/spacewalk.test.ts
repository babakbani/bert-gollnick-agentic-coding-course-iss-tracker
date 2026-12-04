import { describe, it, expect } from 'vitest';
import { spacewalkPose, tetherPoints } from './spacewalk';

type V = { x: number; y: number; z: number };
const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const len = (a: V) => Math.hypot(a.x, a.y, a.z);
const ISS = { x: 1.33, y: 0, z: 0 };

describe('spacewalkPose', () => {
  it('keeps the astronaut 0.07 to 0.11 from the ISS', () => {
    for (const t of [0, 2000, 4000, 6000]) {
      const d = dist(spacewalkPose(ISS, t).astronaut, ISS);
      expect(d).toBeGreaterThanOrEqual(0.07);
      expect(d).toBeLessThanOrEqual(0.11);
    }
  });

  it('stays on the space side of the station', () => {
    for (let t = 0; t <= 8000; t += 250) {
      expect(len(spacewalkPose(ISS, t).astronaut)).toBeGreaterThan(1.33 - 0.01);
    }
  });

  it('repeats every 8 s', () => {
    const a = spacewalkPose(ISS, 1234).astronaut;
    const b = spacewalkPose(ISS, 1234 + 8000).astronaut;
    expect(dist(a, b)).toBeLessThan(1e-9);
  });

  it('drifts: it moves noticeably within 2 s', () => {
    expect(dist(spacewalkPose(ISS, 0).astronaut, spacewalkPose(ISS, 2000).astronaut)).toBeGreaterThan(0.01);
  });

  it('works over the North Pole without NaN', () => {
    const pole = { x: 0, y: 1.33, z: 0 };
    const p = spacewalkPose(pole, 1000).astronaut;
    expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBe(true);
    const d = dist(p, pole);
    expect(d).toBeGreaterThanOrEqual(0.07);
    expect(d).toBeLessThanOrEqual(0.11);
  });
});

describe('tetherPoints', () => {
  const a = { x: 0, y: 0, z: 0 };
  const c = { x: 1, y: 1, z: 0 };
  const b = { x: 2, y: 0, z: 0 };

  it('returns segments + 1 points from a to b', () => {
    const pts = tetherPoints(a, c, b, 24);
    expect(pts).toHaveLength(25);
    expect(pts[0]).toEqual(a);
    expect(pts[24]).toEqual(b);
  });

  it('follows a quadratic Bezier: the midpoint is (1, 0.5, 0)', () => {
    const mid = tetherPoints(a, c, b, 24)[12]!;
    expect(mid.x).toBeCloseTo(1);
    expect(mid.y).toBeCloseTo(0.5);
    expect(mid.z).toBeCloseTo(0);
  });
});
