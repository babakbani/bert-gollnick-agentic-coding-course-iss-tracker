import { describe, it, expect } from 'vitest';
import { inEarthShadow, periodFromTle } from './simIss';

describe('periodFromTle (F028)', () => {
  it('reads the mean motion and gives minutes per orbit', () => {
    // 15.49706978 revs/day -> 1440 / 15.49706978 = 92.9208 min (computed by hand in Python)
    const line2 = '2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087';
    expect(periodFromTle(line2)).toBeCloseTo(92.9208, 3);
  });
  it('is null for a broken line', () => {
    expect(periodFromTle('2 25544 garbage')).toBeNull();
  });
});

describe('inEarthShadow (F028)', () => {
  const sun: [number, number, number] = [1, 0, 0]; // unit vector towards the Sun
  it('is lit on the day side', () => {
    expect(inEarthShadow([6791, 0, 0], sun)).toBe(false);
  });
  it('is eclipsed straight behind the Earth', () => {
    expect(inEarthShadow([-6791, 0, 0], sun)).toBe(true);
  });
  it('is lit behind the Earth but outside its shadow', () => {
    expect(inEarthShadow([-1000, 6791, 0], sun)).toBe(false);
  });
});
