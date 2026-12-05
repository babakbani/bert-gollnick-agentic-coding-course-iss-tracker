import { describe, it, expect } from 'vitest';
import { backToLive, createClock, formatSimTime, isLive, setRate, simTime, spinAngle, SPEEDS } from './simClock';

describe('app clock (F028)', () => {
  it('runs at real speed when created', () => {
    const c = createClock(1000);
    expect(isLive(c, 1000)).toBe(true);
    expect(simTime(c, 11_000)).toBe(11_000);
  });
  it('does not jump when the rate changes', () => {
    const c = setRate(createClock(1000), 60, 11_000);
    expect(simTime(c, 11_000)).toBe(11_000);
    expect(simTime(c, 12_000)).toBe(71_000);
    expect(c.rate).toBe(60);
  });
  it('goes back to live', () => {
    const fast = setRate(createClock(1000), 3600, 11_000);
    const c = backToLive(20_000);
    expect(simTime(c, 20_000)).toBe(20_000);
    expect(c.rate).toBe(1);
    expect(isLive(c, 20_000)).toBe(true);
    expect(isLive(fast, 20_000)).toBe(false);
  });
  it('is not live at 1x when ahead of real time', () => {
    const ahead = setRate(setRate(createClock(0), 60, 0), 1, 100); // 6 s of time at 60x in 0.1 s
    expect(simTime(ahead, 100)).toBe(6000);
    expect(isLive(ahead, 1000)).toBe(false); // 5 s ahead
  });
  it('offers the four speed steps', () => {
    expect(SPEEDS).toEqual([1, 60, 600, 3600]);
  });
});

describe('spinAngle (F028)', () => {
  it('turns once westward per sidereal day', () => {
    expect(spinAngle(86164.0905)).toBeCloseTo(-2 * Math.PI, 9);
    expect(Math.abs(spinAngle(3600) - -0.262516)).toBeLessThan(1e-6);
  });
});

describe('formatSimTime (F028)', () => {
  it('shows the simulated UTC time', () => {
    expect(formatSimTime(new Date(Date.UTC(2026, 11, 5, 12, 5, 9)))).toBe('Simulated 12:05:09 UTC');
  });
});
