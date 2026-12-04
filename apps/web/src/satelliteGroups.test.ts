import { describe, it, expect } from 'vitest';
import { DEFAULT_GROUP, loadGroup, SATELLITE_GROUPS, saveGroup } from './satelliteGroups';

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
