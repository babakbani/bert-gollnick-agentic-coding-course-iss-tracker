import { describe, it, expect } from 'vitest';
import { easeInOut } from './interpolate';
import { lerpDistanceLog, resetDuration, slerpDirection, tweenFrame, type View } from './cameraTween';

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
