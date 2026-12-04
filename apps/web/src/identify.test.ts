import { describe, it, expect } from 'vitest';
import { cardLines, countryName, debrisOrigin, operatorFor, statusLabel, typeLabel } from './identify';

const STARLINK = {
  name: 'STARLINK-1008', type: 'PAY', owner: 'US', launchDate: '2019-11-11', opsStatus: 'P',
  apogeeKm: 356, perigeeKm: 350, inclinationDeg: 53.14,
};

describe('identify', () => {
  it('finds operators by name prefix', () => {
    expect(operatorFor('STARLINK-1008')).toBe('SpaceX');
    expect(operatorFor('oneweb-0012')).toBe('OneWeb (Eutelsat)');
    expect(operatorFor('ISS (ZARYA)')).toBeNull();
  });
  it('names countries from SATCAT codes', () => {
    expect(countryName('PRC')).toBe('China');
    expect(countryName('CIS')).toBe('Russia (former USSR)');
    expect(countryName('XYZ')).toBe('XYZ');
  });
  it('labels types and statuses', () => {
    expect(typeLabel('R/B')).toBe('Rocket body');
    expect(statusLabel('P')).toBe('Partially operational');
    expect(statusLabel('')).toBe('Status unknown');
  });
  it('explains the known debris clouds', () => {
    expect(debrisOrigin('FENGYUN 1C DEB')).toMatch(/2007/);
    expect(debrisOrigin('COSMOS 2251 DEB')).toMatch(/2009/);
    expect(debrisOrigin('IRIDIUM 33 DEB')).toMatch(/2009/);
    expect(debrisOrigin('STARLINK-1008')).toBeNull();
  });
  it('builds the card for STARLINK-1008', () => {
    expect(cardLines(STARLINK)).toEqual([
      'STARLINK-1008 · SpaceX · United States',
      'Payload · Partially operational · Launched 11 Nov 2019',
      'Altitude 350 to 356 km · Inclination 53.1°',
    ]);
  });
  it('shows only what is known', () => {
    expect(cardLines({ name: 'MYSTERY' })).toEqual(['MYSTERY']);
  });
  it('adds the origin line for debris', () => {
    const lines = cardLines({ name: 'FENGYUN 1C DEB', type: 'DEB', owner: 'PRC' });
    expect(lines[0]).toBe('FENGYUN 1C DEB · China');
    expect(lines[1]).toBe('Debris');
    expect(lines.at(-1)).toMatch(/2007 anti-satellite test/);
  });
});
