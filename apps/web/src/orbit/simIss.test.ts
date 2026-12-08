import { describe, it, expect } from 'vitest';
import { inEarthShadow, periodFromTle, simulatedOrbit } from './simIss';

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

describe('simulatedOrbit (F041)', () => {
  const ISS = {
    line1: '1 25544U 98067A   26338.03763307  .00006892  00000+0  12990-3 0  9999',
    line2: '2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087',
  };
  const T = 1796387446 * 1000; // wheretheiss.at: lat -0.689, lon 96.626, alt 418.0 km

  it('regression: the trail ends and the prediction starts exactly at the ISS', () => {
    const o = simulatedOrbit(ISS, new Date(T));
    expect(o.trail.at(-1)).toEqual(o.now);
    expect(o.prediction[0]).toEqual(o.now);
  });
  it('puts the ISS at the independent reference position', () => {
    const { now } = simulatedOrbit(ISS, new Date(T));
    expect(Math.abs(now.lat - -0.689)).toBeLessThan(0.5);
    expect(Math.abs(now.lon - 96.626)).toBeLessThan(0.5);
    expect(Math.abs(now.alt - 418)).toBeLessThan(5);
  });
  it('covers 90 minutes back and 92 minutes ahead, every 30 s', () => {
    const o = simulatedOrbit(ISS, new Date(T));
    expect(o.trail).toHaveLength(181);
    expect(o.prediction).toHaveLength(185);
  });
  it('moves without jumps from one frame to the next at 600x', () => {
    const a = simulatedOrbit(ISS, new Date(T));
    const b = simulatedOrbit(ISS, new Date(T + 10_000));
    expect(b.now).not.toEqual(a.now);
    expect(Math.abs(b.now.lat - a.now.lat)).toBeLessThan(1);
    expect(Math.abs(b.now.lon - a.now.lon)).toBeLessThan(1);
    expect(b.trail.at(-1)).toEqual(b.now);
  });
  it('throws on an invalid TLE', () => {
    expect(() => simulatedOrbit({ line1: 'x', line2: 'y' }, new Date(T))).toThrow();
  });
});
