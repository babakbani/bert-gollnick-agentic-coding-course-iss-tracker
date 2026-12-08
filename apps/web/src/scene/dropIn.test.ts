import { describe, it, expect } from 'vitest';
import { DROP_SECONDS, dropDelay, dropHeight, dropRadius } from './dropIn';

describe('dropHeight (F045)', () => {
  it('falls faster and faster', () => {
    expect(dropHeight(0)).toBe(1);
    expect(dropHeight(0.4)).toBeCloseTo(0.75, 6);
    expect(dropHeight(0.8)).toBeCloseTo(0, 6);
  });
  it('bounces three times, each time lower', () => {
    expect(dropHeight(1.2)).toBeCloseTo(0.25, 6);
    expect(dropHeight(1.6)).toBeCloseTo(0, 6);
    expect(dropHeight(1.8)).toBeCloseTo(0.0625, 6);
    expect(dropHeight(2.1)).toBeCloseTo(0.015625, 6);
  });
  it('comes to rest', () => {
    expect(dropHeight(2.2)).toBeCloseTo(0, 6);
    expect(dropHeight(10)).toBe(0);
  });
  it('never goes below the orbit or above the start', () => {
    for (let i = 0; i <= 300; i++) {
      expect(dropHeight(i / 100)).toBeGreaterThanOrEqual(0);
      expect(dropHeight(i / 100)).toBeLessThanOrEqual(1);
    }
  });
});

describe('dropDelay (F045)', () => {
  it('spreads the pieces, always the same for one piece', () => {
    expect(dropDelay(30000)).toBeCloseTo(0.016, 6);
    expect(dropDelay(30001)).toBeCloseTo(0.510427, 6);
    expect(dropDelay(30002)).toBeCloseTo(0.204854, 6);
  });
});

describe('dropRadius (F045)', () => {
  it('is null until the piece starts, then comes down from 1.5 Earth radii higher', () => {
    expect(dropRadius(1.6, 0, 30000)).toBeNull();
    expect(dropRadius(1.6, 0.416, 30000)).toBeCloseTo(2.725, 6);
  });
  it('is exactly in place after 3 seconds', () => {
    expect(DROP_SECONDS).toBe(3);
    for (const id of [30000, 30001, 30002]) expect(dropRadius(1.6, 3, id)).toBe(1.6);
  });
});
