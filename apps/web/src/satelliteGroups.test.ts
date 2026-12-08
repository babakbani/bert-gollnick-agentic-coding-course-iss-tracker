import { describe, it, expect } from 'vitest';
import { DEFAULT_GROUP, loadGroup, satelliteKind, SATELLITE_GROUPS, saveGroup } from './satelliteGroups';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('satellite groups', () => {
  it('lists brightest, gps, oneweb, starlink, active in that order, brightest first', () => {
    expect(SATELLITE_GROUPS.map((g) => g.id)).toEqual(['brightest', 'gps', 'oneweb', 'starlink', 'active']);
    expect(DEFAULT_GROUP).toBe('brightest');
  });

  it('matches the API allow-list (services/api/src/satellites.ts), debris aside', () => {
    // Same list is pinned in services/api/tests/satellites.test.ts.
    expect(SATELLITE_GROUPS.map((g) => g.id).sort()).toEqual(['active', 'brightest', 'gps', 'oneweb', 'starlink']);
  });

  it('round-trips the chosen group through storage', () => {
    const s = memoryStorage();
    saveGroup('starlink', s);
    expect(loadGroup(s)).toBe('starlink');
  });

  it('falls back to brightest for unknown or missing values', () => {
    const s = memoryStorage();
    expect(loadGroup(s)).toBe('brightest');
    s.setItem('iss-tracker.satellite-group', 'debris');
    expect(loadGroup(s)).toBe('brightest');
    s.setItem('iss-tracker.satellite-group', 'nonsense');
    expect(loadGroup(s)).toBe('brightest');
  });
});

describe('satellite kinds and colours (F038)', () => {
  it('recognises the kind by name, ignoring case', () => {
    expect(satelliteKind('STARLINK-1008')).toBe('starlink');
    expect(satelliteKind('starlink-1008')).toBe('starlink');
    expect(satelliteKind('ONEWEB-0012')).toBe('oneweb');
    expect(satelliteKind('GPS BIIR-5  (PRN 22)')).toBe('gps');
    expect(satelliteKind('NAVSTAR 53 (USA 175)')).toBe('gps');
  });
  it('calls everything else other', () => {
    expect(satelliteKind('ATLAS CENTAUR 2')).toBe('other');
    expect(satelliteKind('GPSTEST')).toBe('other');
    expect(satelliteKind('')).toBe('other');
  });
  it('labels the groups in plain words', () => {
    expect(SATELLITE_GROUPS.map((g) => g.label)).toEqual(['Visible by eye', 'GPS', 'OneWeb', 'Starlink', 'All active']);
  });
  it('gives each group its colour tokens, and all four to All active', () => {
    expect(SATELLITE_GROUPS.map((g) => [g.id, g.tokens])).toEqual([
      ['brightest', ['--satellite']],
      ['gps', ['--satellite-gps']],
      ['oneweb', ['--satellite-oneweb']],
      ['starlink', ['--satellite-starlink']],
      ['active', ['--satellite', '--satellite-gps', '--satellite-oneweb', '--satellite-starlink']],
    ]);
  });
});
