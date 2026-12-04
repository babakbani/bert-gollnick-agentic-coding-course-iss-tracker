import { describe, it, expect } from 'vitest';
import { DEFAULT_LAYERS, lightingFor, loadLayers, saveLayers, toggleLayer } from './layers';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('layers', () => {
  it('starts with every layer on', () => {
    expect(DEFAULT_LAYERS).toEqual({ iss: true, astronauts: true, orbits: true, dayNight: true, spacewalk: true, debris: false, satellites: false, sky: false });
  });
  it('toggles one layer without changing the input', () => {
    const next = toggleLayer(DEFAULT_LAYERS, 'iss');
    expect(next).toEqual({ iss: false, astronauts: true, orbits: true, dayNight: true, spacewalk: true, debris: false, satellites: false, sky: false });
    expect(DEFAULT_LAYERS.iss).toBe(true);
  });
  it('toggling twice restores the state', () => {
    expect(toggleLayer(toggleLayer(DEFAULT_LAYERS, 'orbits'), 'orbits')).toEqual(DEFAULT_LAYERS);
  });
  it('round-trips through storage', () => {
    const s = memoryStorage();
    const state = { iss: false, astronauts: true, orbits: false, dayNight: true, spacewalk: false, debris: true, satellites: true, sky: true };
    saveLayers(state, s);
    expect(loadLayers(s)).toEqual(state);
  });
  it('falls back to defaults for missing or invalid saved data', () => {
    const s = memoryStorage();
    expect(loadLayers(s)).toEqual(DEFAULT_LAYERS);
    s.setItem('iss-tracker.layers', '{not json');
    expect(loadLayers(s)).toEqual(DEFAULT_LAYERS);
  });
  it('fills missing keys from a partial saved object', () => {
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ iss: false }));
    expect(loadLayers(s)).toEqual({ ...DEFAULT_LAYERS, iss: false });
  });
  it('loads spacewalk as on when an older saved state lacks it', () => {
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ iss: true, astronauts: false, orbits: true, dayNight: true }));
    expect(loadLayers(s).spacewalk).toBe(true);
  });
  it('starts the debris layer off', () => {
    expect(DEFAULT_LAYERS.debris).toBe(false);
  });
  it('starts the satellites layer off, also for older saved states', () => {
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ iss: true }));
    expect(DEFAULT_LAYERS.satellites).toBe(false);
    expect(loadLayers(s).satellites).toBe(false);
  });
  it('starts the sky layer off', () => {
    expect(DEFAULT_LAYERS.sky).toBe(false);
  });
  it('lights the Earth from the sun with a night side, or evenly', () => {
    const shaded = lightingFor(true);
    const even = lightingFor(false);
    expect(shaded.sun).toBeGreaterThan(0);
    expect(shaded.ambient).toBeLessThan(even.ambient);
    expect(even.sun).toBe(0);
  });
});
