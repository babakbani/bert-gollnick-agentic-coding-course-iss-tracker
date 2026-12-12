import { describe, it, expect } from 'vitest';
import { ATMOSPHERE_RADIUS, cityLightsStrength, dayFactor, rimStrength } from './atmosphere';

// Sines of the twilight limits, hard-coded: sin(6 deg) and sin(-12 deg).
const SIN_6 = 0.1045;
const SIN_MINUS_12 = -0.2079;

describe('dayFactor (F046)', () => {
  it('is 1 with the Sun overhead', () => {
    expect(dayFactor(1)).toBe(1);
  });
  it('is 0 with the Sun straight below', () => {
    expect(dayFactor(-1)).toBe(0);
  });
  it('is full day once the Sun is 6 degrees up', () => {
    expect(dayFactor(SIN_6)).toBeCloseTo(1, 3);
  });
  it('is full night once the Sun is 12 degrees down', () => {
    expect(dayFactor(SIN_MINUS_12)).toBeCloseTo(0, 3);
  });
  it('is still twilight with the Sun on the horizon', () => {
    const f = dayFactor(0);
    expect(f).toBeGreaterThan(0.4);
    expect(f).toBeLessThan(0.9);
  });
  it('never decreases as the Sun rises', () => {
    const values = [-0.3, -0.2, -0.1, 0, 0.05, 0.1, 0.2].map(dayFactor);
    for (let i = 1; i < values.length; i++) expect(values[i]!).toBeGreaterThanOrEqual(values[i - 1]!);
  });
});

describe('rimStrength (F046)', () => {
  it('is 0 looking straight down through the shell', () => {
    expect(rimStrength(1)).toBeCloseTo(0, 2);
  });
  it('is 1 grazing the rim', () => {
    expect(rimStrength(0)).toBe(1);
  });
  it('stays near the edge: halfway is weaker than 0.5', () => {
    const half = rimStrength(0.5);
    expect(half).toBeGreaterThan(rimStrength(1));
    expect(half).toBeLessThan(rimStrength(0));
    expect(half).toBeLessThan(0.5);
  });
});

describe('ATMOSPHERE_RADIUS (F046)', () => {
  it('is a thin shell, below the lowest drawn orbit (160 km is 1.1256 with F021 scaling)', () => {
    expect(ATMOSPHERE_RADIUS).toBeGreaterThan(1);
    expect(ATMOSPHERE_RADIUS).toBeLessThan(1.05);
    expect(ATMOSPHERE_RADIUS).toBeLessThan(1.1256);
  });
});

describe('cityLightsStrength (F046)', () => {
  it('is 0 at noon and 1 at midnight', () => {
    expect(cityLightsStrength(1)).toBe(0);
    expect(cityLightsStrength(-1)).toBe(1);
  });
  it('is off once the Sun is 6 degrees up and full once it is 12 degrees down', () => {
    expect(cityLightsStrength(SIN_6)).toBeCloseTo(0, 3);
    expect(cityLightsStrength(SIN_MINUS_12)).toBeCloseTo(1, 3);
  });
  it('never increases as the Sun rises', () => {
    const values = [-0.3, -0.2, -0.1, 0, 0.05, 0.1, 0.2].map(cityLightsStrength);
    for (let i = 1; i < values.length; i++) expect(values[i]!).toBeLessThanOrEqual(values[i - 1]!);
  });
});
