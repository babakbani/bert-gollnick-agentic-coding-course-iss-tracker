import { describe, it, expect } from 'vitest';
import { chasePose, travelDirection } from './chaseCamera';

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
