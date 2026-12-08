import { describe, it, expect } from 'vitest';
import { DEBRIS_SOURCES, debrisSource, filterDebris, loadDebrisSource, saveDebrisSource } from './debrisSources';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('debris sources (F037)', () => {
  it('lists all debris first, then the four clouds in order', () => {
    expect(DEBRIS_SOURCES.map((s) => s.id)).toEqual(['all', 'fengyun-1c', 'cosmos-2251', 'iridium-33', 'cosmos-1408']);
  });

  it('labels each choice and names its colour token', () => {
    expect(DEBRIS_SOURCES.map((s) => [s.label, s.token])).toEqual([
      ['All debris', null],
      ['Fengyun 1C (2007)', '--debris'],
      ['Cosmos 2251 (2009)', '--debris-cosmos-2251'],
      ['Iridium 33 (2009)', '--debris-iridium-33'],
      ['Cosmos 1408 (2021)', '--debris-cosmos-1408'],
    ]);
  });

  it('recognises the cloud by name, ignoring case', () => {
    expect(debrisSource('FENGYUN 1C DEB')).toBe('fengyun-1c');
    expect(debrisSource('COSMOS 2251 DEB')).toBe('cosmos-2251');
    expect(debrisSource('iridium 33 deb')).toBe('iridium-33');
    expect(debrisSource('COSMOS 1408 DEB')).toBe('cosmos-1408');
  });

  it('gives null for other names', () => {
    expect(debrisSource('COSMOS 2252 DEB')).toBeNull();
    expect(debrisSource('')).toBeNull();
  });

  it('filters objects by cloud and keeps unknown ones only in all', () => {
    const objects = [{ name: 'FENGYUN 1C DEB' }, { name: 'IRIDIUM 33 DEB' }, { name: 'MYSTERY DEB' }];
    expect(filterDebris(objects, 'all')).toEqual([{ name: 'FENGYUN 1C DEB' }, { name: 'IRIDIUM 33 DEB' }, { name: 'MYSTERY DEB' }]);
    expect(filterDebris(objects, 'iridium-33')).toEqual([{ name: 'IRIDIUM 33 DEB' }]);
    expect(filterDebris(objects, 'cosmos-1408')).toEqual([]);
  });

  it('round-trips the choice through storage under its own key', () => {
    const s = memoryStorage();
    saveDebrisSource('iridium-33', s);
    expect(s.getItem('iss-tracker.debris-source')).toBe('iridium-33');
    expect(loadDebrisSource(s)).toBe('iridium-33');
  });

  it('falls back to all for missing or unknown values and blocked storage', () => {
    const s = memoryStorage();
    expect(loadDebrisSource(s)).toBe('all');
    s.setItem('iss-tracker.debris-source', 'nonsense');
    expect(loadDebrisSource(s)).toBe('all');
    const blocked = {
      getItem: (): string | null => { throw new Error('blocked'); },
      setItem: (): void => { throw new Error('blocked'); },
    };
    expect(loadDebrisSource(blocked)).toBe('all');
    expect(() => saveDebrisSource('iridium-33', blocked)).not.toThrow();
  });
});
