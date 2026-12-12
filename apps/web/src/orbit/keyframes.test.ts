import { describe, it, expect } from 'vitest';
import { alignKeyframes, blendFraction, keyframeSpanMs, nextKeyframeRequest, slerpPoint } from './keyframes';
import { propagateBatch, toSatrecs } from './batch';

const ISS = {
  line1: '1 25544U 98067A   26338.03763307  .00006892  00000+0  12990-3 0  9999',
  line2: '2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087',
};
const AT = 1796387446 * 1000; // wheretheiss.at reference fix (F007), as in batch.test.ts

const close = (actual: ArrayLike<number>, expected: number[], digits = 4) => {
  expect(actual.length).toBe(expected.length);
  expected.forEach((v, i) => expect(actual[i]!).toBeCloseTo(v, digits));
};

describe('keyframeSpanMs (F047)', () => {
  it('is 1 s at 1x and rate x 100 ms when sped up', () => {
    expect(keyframeSpanMs(1)).toBe(1000);
    expect(keyframeSpanMs(60)).toBe(6000);
    expect(keyframeSpanMs(600)).toBe(60000);
    expect(keyframeSpanMs(3600)).toBe(360000);
  });
});

describe('blendFraction (F047)', () => {
  it('goes from 0 at A to 1 at B', () => {
    expect(blendFraction(1000, 1000, 2000)).toBe(0);
    expect(blendFraction(1500, 1000, 2000)).toBe(0.5);
    expect(blendFraction(2000, 1000, 2000)).toBe(1);
  });
  it('never leaves 0 to 1 (worker late, or clock before A)', () => {
    expect(blendFraction(2500, 1000, 2000)).toBe(1);
    expect(blendFraction(500, 1000, 2000)).toBe(0);
  });
  it('is 1, not NaN, when both keyframes are at the same time', () => {
    expect(blendFraction(1000, 1000, 1000)).toBe(1);
  });
});

describe('slerpPoint (F047)', () => {
  it('goes along the curve, not the straight line', () => {
    close(slerpPoint([2, 0, 0], [0, 0, -2], 0.5), [1.4142, 0, -1.4142]);
  });
  it('changes the distance from the centre linearly', () => {
    expect(Math.hypot(...slerpPoint([1, 0, 0], [0, 2, 0], 0.5))).toBeCloseTo(1.5, 4);
  });
  it('is A at 0 and B at 1', () => {
    const a = [1.1, 0.2, -0.3];
    const b = [0.9, 0.5, -0.4];
    close(slerpPoint(a, b, 0), a);
    close(slerpPoint(a, b, 1), b);
  });
  it('handles the same point without dividing by zero', () => {
    close(slerpPoint([1, 0, 0], [1, 0, 0], 0.3), [1, 0, 0]);
  });
  it('accuracy: halfway between ISS positions 6 minutes apart is within 0.01 of SGP4 at 3 minutes', () => {
    const recs = toSatrecs([ISS]);
    const at = (t: number) => Array.from(propagateBatch(recs, new Date(t)).positions.subarray(0, 3));
    const mid = slerpPoint(at(AT), at(AT + 360_000), 0.5);
    const truth = at(AT + 180_000);
    expect(Math.hypot(mid[0]! - truth[0]!, mid[1]! - truth[1]!, mid[2]! - truth[2]!)).toBeLessThan(0.01);
  });
});

describe('nextKeyframeRequest (F047)', () => {
  it('asks for the next keyframe one span after B', () => {
    expect(nextKeyframeRequest({ tA: 0, tB: 360000, pending: false, queued: false }, 100000, 3600)).toEqual({ next: 720000 });
  });
  it('asks for nothing while a request is pending', () => {
    expect(nextKeyframeRequest({ tA: 0, tB: 360000, pending: true, queued: false }, 100000, 3600)).toBeNull();
  });
  it('asks for nothing while the next keyframe is already waiting', () => {
    expect(nextKeyframeRequest({ tA: 0, tB: 360000, pending: false, queued: true }, 100000, 3600)).toBeNull();
  });
  it('starts again after a jump forward', () => {
    expect(nextKeyframeRequest({ tA: 0, tB: 360000, pending: false, queued: false }, 5_000_000, 3600)).toEqual({ pair: [5_000_000, 5_360_000] });
  });
  it('starts again after a jump back (Live after running ahead)', () => {
    expect(nextKeyframeRequest({ tA: 1_000_000, tB: 1_360_000, pending: false, queued: false }, 500_000, 1)).toEqual({ pair: [500_000, 501_000] });
  });
  it('asks for a first pair when there are no keyframes yet', () => {
    expect(nextKeyframeRequest(null, 42_000, 60)).toEqual({ pair: [42_000, 48_000] });
  });
});

describe('alignKeyframes (F047)', () => {
  it('keeps only the objects both keyframes have, in the same order', () => {
    const a = { positions: new Float32Array([1, 0, 0, 2, 0, 0, 3, 0, 0]), indices: new Int32Array([0, 1, 3]), count: 3 };
    const b = { positions: new Float32Array([0, 1, 0, 0, 3, 0, 0, 4, 0]), indices: new Int32Array([0, 3, 4]), count: 3 };
    const out = alignKeyframes(a, b);
    expect(out.count).toBe(2);
    expect(Array.from(out.indices.subarray(0, 2))).toEqual([0, 3]);
    expect(Array.from(out.a.subarray(0, 6))).toEqual([1, 0, 0, 3, 0, 0]);
    expect(Array.from(out.b.subarray(0, 6))).toEqual([0, 1, 0, 0, 3, 0]);
  });
});
