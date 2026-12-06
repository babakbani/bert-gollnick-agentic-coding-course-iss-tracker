import { describe, it, expect } from 'vitest';
import { chasePose, followDirection, FOLLOW_TILT_DEG, LOCK_PITCH_DEG, travelDirection } from './chaseCamera';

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

describe('chasePose with pitchDeg (F035)', () => {
  const close6 = (a: readonly number[], b: number[]) => close(a, b, 1e-6);
  it('looks 30 degrees below the horizontal from the same position', () => {
    const pose = chasePose([1.33, 0, 0], [0, 0, -1], { pitchDeg: 30 })!;
    close6(pose.position, [1.48, 0, 0.35]);
    close6(pose.lookAt, [0.98, 0, -0.5160254]);
    close6(pose.up, [1, 0, 0]);
  });
  it('has a unit view direction pointing 30 degrees down', () => {
    const pose = chasePose([1.33, 0, 0], [0, 0, -1], { pitchDeg: 30 })!;
    const d = pose.lookAt.map((v, i) => v - pose.position[i]!);
    const l = Math.hypot(d[0]!, d[1]!, d[2]!);
    close6(d.map((v) => v / l), [-0.5, 0, -0.8660254]);
  });
  it('keeps the same angle when zoomed out', () => {
    const pose = chasePose([1.33, 0, 0], [0, 0, -1], { back: 0.7, rise: 0.3, pitchDeg: 30 })!;
    close6(pose.position, [1.63, 0, 0.7]);
    close6(pose.lookAt, [1.13, 0, -0.1660254]);
  });
  it('looks level and straight ahead with pitchDeg 0', () => {
    close6(chasePose([1.33, 0, 0], [0, 0, -1], { pitchDeg: 0 })!.lookAt, [1.48, 0, -0.65]);
  });
  it('ignores the vertical part of the direction of travel', () => {
    const a = chasePose([1.33, 0, 0], [0.2, 0, -1], { pitchDeg: 30 })!;
    const b = chasePose([1.33, 0, 0], [0, 0, -1], { pitchDeg: 30 })!;
    close6(a.position, b.position as number[]);
    close6(a.lookAt, b.lookAt as number[]);
  });
  it('still returns null without a usable direction', () => {
    expect(chasePose([1.33, 0, 0], [0, 0, 0], { pitchDeg: 30 })).toBeNull();
  });
  it('LOCK_PITCH_DEG is 30', () => {
    expect(LOCK_PITCH_DEG).toBe(30);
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
