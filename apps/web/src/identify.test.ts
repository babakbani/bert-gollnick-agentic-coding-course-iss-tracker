import { describe, it, expect } from 'vitest';
import { CARD_ICONS, cardIcon, cardLines, countryName, debrisOrigin, formatRcs, operatorFor, orbitalSpeedKmh, purposeFor, rcsBand, statusLabel, typeLabel } from './identify';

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
    expect(statusLabel('P')).toBe('Partly active');
    expect(statusLabel('')).toBe('Status not published');
  });
  it('explains the known debris clouds', () => {
    expect(debrisOrigin('FENGYUN 1C DEB')).toMatch(/2007/);
    expect(debrisOrigin('COSMOS 2251 DEB')).toMatch(/2009/);
    expect(debrisOrigin('IRIDIUM 33 DEB')).toMatch(/2009/);
    expect(debrisOrigin('STARLINK-1008')).toBeNull();
  });
  it('builds the card for STARLINK-1008', () => {
    expect(cardLines(STARLINK)).toEqual([
      'STARLINK-1008',
      'SpaceX · United States',
      'Communications (internet)',
      'Partly active · Launched 11 Nov 2019',
      'Altitude 350 to 356 km',
      'Inclination 53.1°',
    ]);
  });
  it('shows only what is known', () => {
    expect(cardLines({ name: 'MYSTERY' })).toEqual(['MYSTERY']);
  });
  it('adds the origin line for debris', () => {
    const lines = cardLines({ name: 'FENGYUN 1C DEB', type: 'DEB', owner: 'PRC' });
    expect(lines[0]).toBe('FENGYUN 1C DEB');
    expect(lines[1]).toBe('China');
    expect(lines[2]).toBe('Debris');
    expect(lines.at(-1)).toMatch(/2007 anti-satellite test/);
  });
});

describe('radar size (F020)', () => {
  it('puts RCS into the usual size bands', () => {
    expect(rcsBand(0.05)).toBe('small');
    expect(rcsBand(0.1)).toBe('medium');
    expect(rcsBand(1)).toBe('medium');
    expect(rcsBand(1.01)).toBe('large');
    expect(rcsBand(null)).toBeNull();
  });
  it('formats RCS in m²', () => {
    expect(formatRcs(0.4937)).toBe('0.49 m²');
    expect(formatRcs(2.519)).toBe('2.52 m²');
    expect(formatRcs(399.0524)).toBe('399 m²');
    expect(formatRcs(12345.6)).toBe('12,346 m²');
    expect(formatRcs(0.004)).toBe('<0.01 m²');
  });
  it('adds the radar size to the orbit line', () => {
    const piece = { name: 'IRIDIUM 33 DEB', type: 'DEB', perigeeKm: 768, apogeeKm: 781, inclinationDeg: 86.39 };
    expect(cardLines({ ...piece, rcsM2: 0.4937 })[3]).toBe('Inclination 86.4° · Radar size 0.49 m² (medium)');
    expect(cardLines({ ...piece, rcsM2: null })[3]).toBe('Inclination 86.4°');
  });
});

describe('current altitude on the card (F021)', () => {
  it('adds "Now" to the orbit line', () => {
    const piece = { name: 'IRIDIUM 33 DEB', type: 'DEB', perigeeKm: 768, apogeeKm: 781 };
    expect(cardLines({ ...piece, nowAltitudeKm: 812.4 })[2]).toBe('Altitude 768 to 781 km · Now 812 km');
    expect(cardLines(piece)[2]).toBe('Altitude 768 to 781 km');
  });
});

describe('richer satellite card (F026)', () => {
  it('names the purpose from the name', () => {
    expect(purposeFor('STARLINK-1008', 'PAY')).toBe('Communications (internet)');
    expect(purposeFor('NAVSTAR 81 (USA 319)', 'PAY')).toBe('Navigation');
    expect(purposeFor('NOAA 19', 'PAY')).toBe('Weather');
  });
  it('uses the type for debris and rocket stages, and nothing when unknown', () => {
    expect(purposeFor('FENGYUN 1C DEB', 'DEB')).toBe('Debris');
    expect(purposeFor('SL-3 R/B', 'R/B')).toBe('Spent rocket stage');
    expect(purposeFor('MYSTERY', 'PAY')).toBeNull();
  });
  it('words the status plainly', () => {
    expect(statusLabel('+')).toBe('Active');
    expect(statusLabel('-')).toBe('Inactive (decommissioned or failed)');
    expect(statusLabel('')).toBe('Status not published');
  });
  it('works out the speed from the period (hand-computed references)', () => {
    expect(Math.abs(orbitalSpeedKmh(92.92) - 27571)).toBeLessThan(5);
    expect(Math.abs(orbitalSpeedKmh(718) - 13946)).toBeLessThan(5);
    expect(Math.abs(orbitalSpeedKmh(92.92, 420) - 27590)).toBeLessThan(5);
  });
  it('builds the six-line card for STARLINK-1008', () => {
    expect(cardLines({ ...STARLINK, periodMin: 91.5, nowAltitudeKm: 352 })).toEqual([
      'STARLINK-1008',
      'SpaceX · United States',
      'Communications (internet)',
      'Partly active · Launched 11 Nov 2019',
      'Altitude 350 to 356 km · Now 352 km · 27,700 km/h',
      'Orbits every 91.5 min · Inclination 53.1°',
    ]);
  });
  it('shows a rocket stage without status words', () => {
    const lines = cardLines({ name: 'SL-3 R/B', type: 'R/B', opsStatus: '', owner: 'CIS', launchDate: '1981-03-05' });
    expect(lines).toContain('Spent rocket stage');
    expect(lines).toContain('Launched 5 Mar 1981');
    expect(lines.join(' ')).not.toMatch(/Active|Inactive|Status/);
  });
});

describe('card picture (F030)', () => {
  it('shows a satellite for payloads', () => {
    expect(cardIcon('PAY')).toBe('satellite');
  });
  it('shows a rocket stage for rocket bodies', () => {
    expect(cardIcon('R/B')).toBe('rocket');
  });
  it('shows a rock for debris and unknown objects', () => {
    expect(cardIcon('DEB')).toBe('rock');
    expect(cardIcon('UNK')).toBe('rock');
  });
  it('shows nothing without a type', () => {
    expect(cardIcon(undefined)).toBeNull();
    expect(cardIcon(null)).toBeNull();
  });
  it('points at the three pictures', () => {
    expect(CARD_ICONS.satellite).toEqual({ src: '/icons/card-satellite.png', alt: 'Satellite' });
    expect(CARD_ICONS.rocket).toEqual({ src: '/icons/card-rocket.png', alt: 'Rocket stage' });
    expect(CARD_ICONS.rock).toEqual({ src: '/icons/card-rock.png', alt: 'Debris' });
  });
});
