import { describe, it, expect } from 'vitest';
import { chasePose, followDirection, FOLLOW_TILT_DEG, travelDirection } from './chaseCamera';

const close = (a: readonly number[], b: number[], eps = 1e-4) => b.forEach((v, i) => expect(Math.abs(a[i]! - v)).toBeLessThan(eps));

describe('chasePose (F025)', () => {
  it('hovers behind and above the ISS, looking ahead, with the local vertical as up', () => {
    const pose = chasePose([1.33, 0, 0], [0, 0, -1])!;
    close(pose.position, [1.48, 0, 0.35]);
    close(pose.lookAt, [1.33, 0, -0.5]);
    close(pose.up, [1, 0, 0]);
  });
  it('ignores the vertical part of the direction of travel', () => {
    const a = chasePose([1.33, 0, 0], [0.2, 0, -1])!;
    const b = chasePose([1.33, 0, 0], [0, 0, -1])!;
    close(a.position, b.position as number[]);
    close(a.lookAt, b.lookAt as number[]);
  });
  it('moves further back and up when zoomed out', () => {
    close(chasePose([1.33, 0, 0], [0, 0, -1], { back: 0.7, rise: 0.3 })!.position, [1.63, 0, 0.7]);
  });
  it('returns null without a usable direction', () => {
    expect(chasePose([1.33, 0, 0], [0, 0, 0])).toBeNull();
    expect(chasePose([1.33, 0, 0], [1, 0, 0])).toBeNull();
  });
});

describe('travelDirection (F025)', () => {
  it('is the normalised step between two positions', () => {
    close(travelDirection([1, 0, 0], [1, 0, -0.01])!, [0, 0, -1]);
  });
  it('is null for equal positions', () => {
    expect(travelDirection([1, 0, 0], [1, 0, 0])).toBeNull();
  });
});

describe('followDirection (F033)', () => {
  // ISS on the equator at lon 0 moving east (towards -Z): orbit normal [0, 1, 0].
  it('regression: tilts the follow camera 30 degrees out of the orbit plane', () => {
    close(followDirection([1, 0, 0], [0, 0, -1], 30)!, [0.8660254, 0.5, 0], 1e-6);
  });
  it('is straight above the ISS with no tilt', () => {
    close(followDirection([1, 0, 0], [0, 0, -1], 0)!, [1, 0, 0], 1e-6);
  });
  it('ignores the ISS distance and any vertical part of the velocity', () => {
    close(followDirection([2, 0, 0], [0, 0, -1], 30)!, [0.8660254, 0.5, 0], 1e-6);
    close(followDirection([1, 0, 0], [1, 0, -1], 30)!, [0.8660254, 0.5, 0], 1e-6);
  });
  it('returns a unit vector', () => {
    const d = followDirection([0.6, 0.8, 0], [0, 0, -1], 30)!;
    expect(Math.abs(Math.hypot(...d) - 1)).toBeLessThan(1e-9);
  });
  it('returns null without a usable orbit plane', () => {
    expect(followDirection([0, 0, 0], [0, 0, -1], 30)).toBeNull();
    expect(followDirection([1, 0, 0], [2, 0, 0], 30)).toBeNull();
  });
  it('uses a 30 degree tilt by default', () => {
    expect(FOLLOW_TILT_DEG).toBe(30);
  });
});
