import { describe, it, expect } from 'vitest';
import { subsolarPoint } from './sun';

// Reference values are hard-coded (solstice declination 23.44 deg; equation of time from
// almanac tables), plus an independent cross-check from wheretheiss.at's solar_lat/solar_lon.
describe('subsolarPoint', () => {
  it('June solstice 2026-06-21 12:00 UTC: about 23.44 N, lon about 0', () => {
    const p = subsolarPoint(new Date('2026-06-21T12:00:00Z'));
    expect(Math.abs(p.lat - 23.44)).toBeLessThan(1);
    expect(Math.abs(p.lon - 0.4)).toBeLessThan(1);
  });
  it('December solstice 2026-12-21 12:00 UTC: about 23.44 S, lon about -0.5', () => {
    const p = subsolarPoint(new Date('2026-12-21T12:00:00Z'));
    expect(Math.abs(p.lat + 23.44)).toBeLessThan(1);
    expect(Math.abs(p.lon + 0.5)).toBeLessThan(1);
  });
  it('March equinox 2026-03-20 12:00 UTC: latitude within 1 degree of 0', () => {
    expect(Math.abs(subsolarPoint(new Date('2026-03-20T12:00:00Z')).lat)).toBeLessThan(1);
  });
  it('moves about 90 degrees west in 6 hours', () => {
    const a = subsolarPoint(new Date('2026-06-21T12:00:00Z'));
    const b = subsolarPoint(new Date('2026-06-21T18:00:00Z'));
    expect(Math.abs(a.lon - b.lon - 90)).toBeLessThan(1);
  });
  it('matches wheretheiss.at solar_lat -22.27488 / solar_lon -10.14556 at 1796387446', () => {
    const p = subsolarPoint(new Date(1796387446 * 1000));
    expect(Math.abs(p.lat + 22.27488)).toBeLessThan(1);
    expect(Math.abs(p.lon + 10.14556)).toBeLessThan(1);
  });
});
