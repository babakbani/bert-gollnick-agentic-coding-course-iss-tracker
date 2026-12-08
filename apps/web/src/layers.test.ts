import { describe, it, expect } from 'vitest';
import { DEFAULT_LAYERS, LAYER_KEYS, LAYER_LABELS, lightingFor, loadLayers, saveLayers, toggleLayer } from './layers';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('layers', () => {
  it('starts with every layer on', () => {
    expect(DEFAULT_LAYERS).toEqual({ iss: true, astronauts: true, orbits: true, earthSkin: true, dayNight: true, spacewalk: true, debris: false, satellites: false, sky: false, altitude: false, timeZones: false });
  });
  it('toggles one layer without changing the input', () => {
    const next = toggleLayer(DEFAULT_LAYERS, 'iss');
    expect(next).toEqual({ iss: false, astronauts: true, orbits: true, earthSkin: true, dayNight: true, spacewalk: true, debris: false, satellites: false, sky: false, altitude: false, timeZones: false });
    expect(DEFAULT_LAYERS.iss).toBe(true);
  });
  it('toggling twice restores the state', () => {
    expect(toggleLayer(toggleLayer(DEFAULT_LAYERS, 'orbits'), 'orbits')).toEqual(DEFAULT_LAYERS);
  });
  it('round-trips through storage', () => {
    const s = memoryStorage();
    const state = { iss: false, astronauts: true, orbits: false, earthSkin: true, dayNight: true, spacewalk: false, debris: true, satellites: true, sky: true, altitude: true, timeZones: true };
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

describe('altitude layer (F021)', () => {
  it('starts off, and an older saved state without it loads it as off', () => {
    expect(DEFAULT_LAYERS.altitude).toBe(false);
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ iss: true, debris: true }));
    expect(loadLayers(s).altitude).toBe(false);
  });
});

describe('toolbar order (F024)', () => {
  it('puts Spacewalker right after ISS and Astronauts last', () => {
    expect(LAYER_KEYS).toEqual(['iss', 'spacewalk', 'orbits', 'earthSkin', 'dayNight', 'timeZones', 'debris', 'satellites', 'sky', 'altitude', 'astronauts']);
    expect(LAYER_KEYS[1]).toBe('spacewalk');
    expect(LAYER_KEYS.at(-1)).toBe('astronauts');
  });
  it('labels the spacewalk layer "Spacewalker"', () => {
    expect(LAYER_LABELS.spacewalk).toBe('Spacewalker');
  });
  it('regression: choices saved under the old order still load by key', () => {
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ astronauts: false, spacewalk: true }));
    const l = loadLayers(s);
    expect(l.astronauts).toBe(false);
    expect(l.spacewalk).toBe(true);
  });
});

describe('time zones layer (F027)', () => {
  it('is off by default, also for older saved state', () => {
    expect(DEFAULT_LAYERS.timeZones).toBe(false);
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ iss: true }));
    expect(loadLayers(s).timeZones).toBe(false);
  });
  it('sits right after Day/night', () => {
    expect(LAYER_KEYS.indexOf('timeZones')).toBe(LAYER_KEYS.indexOf('dayNight') + 1);
    expect(LAYER_LABELS.timeZones).toBe('Time zones');
  });
});

describe('Earth skin layer (F040)', () => {
  it('is on by default, can be turned off, and has its label', () => {
    expect(DEFAULT_LAYERS.earthSkin).toBe(true);
    expect(toggleLayer(DEFAULT_LAYERS, 'earthSkin').earthSkin).toBe(false);
    expect(LAYER_LABELS.earthSkin).toBe('Earth skin');
  });
  it('is always on when the app starts, whatever was saved; other layers keep their choice', () => {
    const s = memoryStorage();
    s.setItem('iss-tracker.layers', JSON.stringify({ earthSkin: false, iss: false }));
    expect(loadLayers(s).earthSkin).toBe(true);
    expect(loadLayers(s).iss).toBe(false);
    s.setItem('iss-tracker.layers', JSON.stringify({ iss: true }));
    expect(loadLayers(s).earthSkin).toBe(true);
  });
});
