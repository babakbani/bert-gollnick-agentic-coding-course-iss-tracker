import { describe, it, expect } from 'vitest';
import { CARD_ICONS, cardIcon, cardLines, cardPeriodMin, countryName, debrisOrigin, formatRcs, operatorFor, orbitalSpeedKmh, purposeFor, rcsBand, statusLabel, typeLabel } from './identify';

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
      'Altitude 350 to 356 km · Now 352 km',
      'Speed 27,700 km/h',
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

describe('card picture (F030, F039)', () => {
  const debris = { name: 'FENGYUN 1C DEB', type: 'DEB', rcsM2: 0.02 };

  it('shows a satellite for working satellites, also when the status is not published', () => {
    expect(cardIcon({ name: 'STARLINK-1008', type: 'PAY', opsStatus: '+' })).toBe('satellite');
    expect(cardIcon({ name: 'COSMOS 1536', type: 'PAY', opsStatus: '' })).toBe('satellite');
    expect(cardIcon({ name: 'X', type: 'PAY' })).toBe('satellite');
  });
  it('shows a dead satellite for inactive, decayed and broken-up satellites', () => {
    expect(cardIcon({ name: 'SEASAT 1', type: 'PAY', opsStatus: '-' })).toBe('dead');
    expect(cardIcon({ name: 'SEASAT 1', type: 'PAY', opsStatus: 'D' })).toBe('dead');
    expect(cardIcon({ name: 'COSMOS 2251', type: 'PAY', opsStatus: '' })).toBe('dead');
  });
  it('shows a rocket stage for rocket bodies', () => {
    expect(cardIcon({ name: 'SL-3 R/B', type: 'R/B' })).toBe('rocket');
  });
  it('shows small debris as one of three pieces, always the same for one object', () => {
    expect(cardIcon({ ...debris, noradId: 30000 })).toBe('panel');
    expect(cardIcon({ ...debris, noradId: 30001 })).toBe('plate');
    expect(cardIcon({ ...debris, noradId: 30002 })).toBe('foil');
    expect(cardIcon(debris)).toBe('plate');
  });
  it('shows medium and large debris as a wreck', () => {
    expect(cardIcon({ ...debris, noradId: 30000, rcsM2: 0.1 })).toBe('wreck');
    expect(cardIcon({ ...debris, noradId: 30000, rcsM2: 2 })).toBe('wreck');
    expect(cardIcon({ ...debris, noradId: 30000, rcsM2: 0.09 })).toBe('panel');
    expect(cardIcon({ ...debris, noradId: 30000, rcsM2: null })).toBe('panel');
  });
  it('shows a rock for unknown objects', () => {
    expect(cardIcon({ name: 'X', type: 'UNK' })).toBe('rock');
  });
  it('shows nothing without a type', () => {
    expect(cardIcon({ name: 'X' })).toBeNull();
    expect(cardIcon({ name: 'X', type: null })).toBeNull();
  });
  it('points at the eight pictures', () => {
    expect(CARD_ICONS).toEqual({
      satellite: { src: '/icons/card-satellite.png', alt: 'Satellite' },
      dead: { src: '/icons/card-dead.png', alt: 'Dead satellite' },
      rocket: { src: '/icons/card-rocket.png', alt: 'Rocket stage' },
      wreck: { src: '/icons/card-wreck.png', alt: 'Debris' },
      panel: { src: '/icons/card-panel.png', alt: 'Debris' },
      plate: { src: '/icons/card-plate.png', alt: 'Debris' },
      foil: { src: '/icons/card-foil.png', alt: 'Debris' },
      rock: { src: '/icons/card-rock.png', alt: 'Unknown object' },
    });
  });
});

describe('speed on its own line (F036)', () => {
  const ISS_LINE2 = '2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087';
  const speedLine = (lines: string[]) => lines.find((l) => l.startsWith('Speed'));

  it('puts the speed right after the altitude line', () => {
    const lines = cardLines({ ...STARLINK, periodMin: 91.5, nowAltitudeKm: 352 });
    const i = lines.indexOf('Speed 27,700 km/h');
    expect(lines[i - 1]).toBe('Altitude 350 to 356 km · Now 352 km');
    expect(lines[i + 1]).toMatch(/^Orbits every 91\.5 min/);
  });
  it('uses the orbit data (TLE) when the catalogue has no period', () => {
    expect(speedLine(cardLines({ name: 'FENGYUN 1C DEB', type: 'DEB', line2: ISS_LINE2, nowAltitudeKm: 420 }))).toBe('Speed 27,600 km/h');
  });
  it('prefers the catalogue period', () => {
    expect(cardPeriodMin({ name: 'X', periodMin: 91.5, line2: ISS_LINE2 })).toBe(91.5);
    expect(cardPeriodMin({ name: 'X', line2: ISS_LINE2 })).toBeCloseTo(92.9208, 3);
  });
  it('has no speed line without a usable period', () => {
    expect(cardPeriodMin({ name: 'X' })).toBeNull();
    expect(cardPeriodMin({ name: 'X', line2: 'garbage' })).toBeNull();
    expect(speedLine(cardLines({ name: 'X', type: 'DEB', line2: 'garbage', nowAltitudeKm: 420 }))).toBeUndefined();
  });
});
