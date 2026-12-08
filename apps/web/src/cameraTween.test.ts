import { describe, it, expect } from 'vitest';
import { easeInOut } from './interpolate';
import { angleBetween, glideFraction, lerpDistanceLog, resetDuration, slerpDirection, turnTowards, tweenFrame, type Vec3, type View } from './cameraTween';

const close = (a: number[], b: number[], eps = 1e-4) => a.forEach((v, i) => expect(Math.abs(v - b[i]!)).toBeLessThan(eps));

describe('resetDuration (F022)', () => {
  it('grows with the angle to turn', () => {
    expect(resetDuration(Math.PI, 4.123, 4.123)).toBeCloseTo(2.0, 6);
    expect(resetDuration(Math.PI / 2, 4.123, 4.123)).toBeCloseTo(1.4, 6);
  });
  it('adds time for a big zoom change and is capped', () => {
    expect(resetDuration(0, 10, 4.123)).toBeCloseTo(1.2, 6);
    expect(resetDuration(Math.PI, 1.3, 4.123)).toBeCloseTo(2.4, 6);
  });
  it('is 0 when already at the start view', () => {
    expect(resetDuration(0.005, 4.123, 4.14)).toBe(0);
  });
});

describe('slerpDirection (F022)', () => {
  it('turns along the great circle', () => {
    close(slerpDirection([1, 0, 0], [0, 0, -1], 0.5), [0.7071, 0, -0.7071]);
    close(slerpDirection([1, 0, 0], [0, 0, -1], 0), [1, 0, 0]);
    close(slerpDirection([1, 0, 0], [0, 0, -1], 1), [0, 0, -1]);
  });
  it('turns about +Y for opposite directions, about +X when both are on the Y axis', () => {
    close(slerpDirection([1, 0, 0], [-1, 0, 0], 0.5), [0, 0, -1]);
    close(slerpDirection([0, 1, 0], [0, -1, 0], 0.5), [0, 0, 1]);
  });
});

describe('lerpDistanceLog (F022)', () => {
  it('zooms evenly on a log scale', () => {
    expect(lerpDistanceLog(10, 2.5, 0.5)).toBeCloseTo(5, 6);
    expect(lerpDistanceLog(10, 2.5, 0)).toBe(10);
    expect(lerpDistanceLog(10, 2.5, 1)).toBe(2.5);
  });
});

describe('speed profile (F022)', () => {
  it('starts slowly, is fastest halfway, and slows down at the end', () => {
    expect(easeInOut(0.25)).toBeCloseTo(0.15625, 6);
    expect(easeInOut(0.5)).toBeCloseTo(0.5, 6);
    expect(easeInOut(0.75)).toBeCloseTo(0.84375, 6);
    expect(easeInOut(0.55) - easeInOut(0.45)).toBeGreaterThan(easeInOut(0.1) - easeInOut(0));
  });
});

describe('tweenFrame (F022)', () => {
  const start: View = { dir: [0, 0, 1], distance: 10, target: [0.5, 0, 0] };
  const end: View = { dir: [1, 0, 0], distance: 4.123, target: [0, 0, 0] };
  it('starts at the start view', () => {
    const f = tweenFrame(start, end, 1.4, 0);
    close(f.dir, [0, 0, 1]);
    expect(f.distance).toBeCloseTo(10, 6);
    close(f.target, [0.5, 0, 0]);
    expect(f.done).toBe(false);
  });
  it('arrives exactly at the end view and reports done', () => {
    const f = tweenFrame(start, end, 1.4, 1.5);
    expect(f.dir).toEqual([1, 0, 0]);
    expect(f.distance).toBe(4.123);
    expect(f.target).toEqual([0, 0, 0]);
    expect(f.done).toBe(true);
  });
});

describe('glideFraction (F042)', () => {
  it('is the part of the remaining way that this frame covers', () => {
    expect(glideFraction(0, 0.5)).toBeCloseTo(0.5, 9);
    expect(glideFraction(0.5, 0.75)).toBeCloseTo(0.5, 9);
    expect(glideFraction(0.3, 0.3)).toBe(0);
  });
  it('covers everything that is left at the end', () => {
    expect(glideFraction(0.9, 1)).toBe(1);
    expect(glideFraction(1, 1)).toBe(1);
  });
});

describe('turnTowards (F042)', () => {
  it('turns part of the way', () => {
    close(turnTowards([1, 0, 0], [0, 0, -1], 0.5), [0.7071, 0, -0.7071]);
    close(turnTowards([1, 0, 0], [0, 0, -1], 0), [1, 0, 0]);
    close(turnTowards([1, 0, 0], [0, 0, -1], 1), [0, 0, -1]);
  });
  it('goes around the axis, not over the pole', () => {
    expect(turnTowards([0.7071, 0.7071, 0], [-0.7071, 0.7071, 0], 0.5)[1]).toBeCloseTo(0.7071, 4);
  });
  it('takes the short way across the date line', () => {
    close(turnTowards([-0.9848, 0, -0.1736], [-0.9848, 0, 0.1736], 0.5), [-1, 0, 0]);
  });
  it('gives usable directions from straight above the pole', () => {
    for (const t of [0, 0.25, 0.5, 1]) {
      expect(Math.hypot(...turnTowards([0, 1, 0], [1, 0, 0], t))).toBeCloseTo(1, 9);
    }
  });
  it('regression: glides to a goal that moves as fast as the ISS at 600x, without a jump', () => {
    const rad = Math.PI / 180;
    const at = (lat: number, lon: number): Vec3 => [
      Math.cos(lat * rad) * Math.cos(lon * rad), Math.sin(lat * rad), -Math.cos(lat * rad) * Math.sin(lon * rad),
    ];
    let dir = at(14, 0);
    let goal = at(20, 170);
    let p = 0;
    const turned: number[] = [];
    for (let i = 1; i <= 120; i++) {
      goal = at(20, 170 + (39 * i) / 60);
      const next = easeInOut(i / 120);
      const to = turnTowards(dir, goal, glideFraction(p, next));
      turned.push(angleBetween(dir, to) / rad);
      dir = to;
      p = next;
    }
    expect(turned[0]).toBeLessThan(0.1);
    expect(Math.max(...turned)).toBeLessThan(3.5);
    close(dir, goal, 1e-9);
  });
});
