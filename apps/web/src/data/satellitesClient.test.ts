import { describe, it, expect } from 'vitest';
import { parseSatellitesResponse } from './satellitesClient';

const OBJ = {
  noradId: 44714, name: 'STARLINK-1008', line1: '1 x', line2: '2 x', objectId: '2019-074B', type: 'PAY',
  owner: 'US', launchDate: '2019-11-11', opsStatus: 'P', apogeeKm: 356, perigeeKm: 350, inclinationDeg: 53.14,
};

describe('parseSatellitesResponse', () => {
  it('accepts a valid response', () => {
    const r = parseSatellitesResponse({ group: 'starlink', count: 1, fetchedAt: 'x', stale: false, objects: [OBJ] });
    expect(r.objects[0]!.name).toBe('STARLINK-1008');
  });
  it('rejects a body without an objects array', () => {
    expect(() => parseSatellitesResponse({ group: 'x' })).toThrow();
  });
  it('drops objects without TLE lines', () => {
    const r = parseSatellitesResponse({ group: 'x', count: 2, fetchedAt: 'x', stale: false, objects: [OBJ, { name: 'X' }] });
    expect(r.objects).toHaveLength(1);
  });
});
