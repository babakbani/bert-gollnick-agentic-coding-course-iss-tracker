import { describe, it, expect } from 'vitest';
import { attachHead, createTrailSource, type P } from './trailSource';

const a: P = [1, 0, 0];
const b: P = [1, 0, -0.01];
const c: P = [1, 0, -0.02];
const d: P = [1, 0, -0.03];

describe('trail source (F031)', () => {
  it('regression: a live fix does not replace the simulated trail while time is not live', () => {
    const t = createTrailSource(10);
    t.onSimulated([a, b, c]);
    expect(t.onLiveFix(d, false)).toBeNull();
  });
  it('returns the live history when live', () => {
    const t = createTrailSource(10);
    t.onLiveFix(a, true);
    expect(t.onLiveFix(d, true)).toEqual([a, d]);
  });
  it('keeps live fixes received while not live, for going back to live', () => {
    const t = createTrailSource(10);
    t.onLiveFix(a, true);
    t.onLiveFix(b, false);
    t.onLiveFix(c, false);
    expect(t.onBackToLive()).toEqual([a, b, c]);
  });
  it('returns the simulated points', () => {
    expect(createTrailSource(10).onSimulated([a, b])).toEqual([a, b]);
  });
  it('caps the live history', () => {
    const t = createTrailSource(3);
    for (const p of [a, b, c, d]) t.onLiveFix(p, true);
    expect(t.onBackToLive()).toEqual([b, c, d]);
  });
});

describe('attachHead (F031)', () => {
  it('replaces the newest point with a close head', () => {
    expect(attachHead([a, b], [1, 0, -0.012], 0.1)).toEqual([a, [1, 0, -0.012]]);
  });
  it('regression: never joins a far head', () => {
    expect(attachHead([a, b], [-1, 0, 0], 0.1)).toEqual([a, b]);
  });
  it('handles empty and single-point trails', () => {
    expect(attachHead([], a, 0.1)).toEqual([]);
    expect(attachHead([a], b, 0.1)).toEqual([b]);
  });
});
