import { describe, it, expect } from 'vitest';
import { DEFAULT_GRAPHICS_LEVEL, GRAPHICS_LEVELS, effectsFor, loadGraphicsLevel, saveGraphicsLevel } from './graphics';

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};
const brokenStorage = {
  getItem: (): string | null => {
    throw new Error('blocked');
  },
  setItem: (): void => {
    throw new Error('blocked');
  },
};
const NONE = { atmosphere: false, sunShaded: false, cityLights: false };

describe('graphics levels (F046)', () => {
  it('offers Basic, Atmosphere and Full, in that order', () => {
    expect(GRAPHICS_LEVELS.map((l) => l.id)).toEqual(['basic', 'atmosphere', 'full']);
    expect(GRAPHICS_LEVELS.map((l) => l.label)).toEqual(['Basic', 'Atmosphere', 'Full']);
  });
  it('defaults to Full', () => {
    expect(DEFAULT_GRAPHICS_LEVEL).toBe('full');
  });
});

describe('saving the graphics level (F046)', () => {
  it('round-trips each level under iss-tracker.graphics', () => {
    for (const { id } of GRAPHICS_LEVELS) {
      const s = memoryStorage();
      saveGraphicsLevel(id, s);
      expect(s.m.get('iss-tracker.graphics')).toBe(id);
      expect(loadGraphicsLevel(s)).toBe(id);
    }
  });
  it('loads the default when nothing or an unknown level is saved', () => {
    const s = memoryStorage();
    expect(loadGraphicsLevel(s)).toBe('full');
    s.setItem('iss-tracker.graphics', 'ultra');
    expect(loadGraphicsLevel(s)).toBe('full');
  });
  it('regression: a level saved before Full existed is kept, not replaced by the new default', () => {
    const s = memoryStorage();
    s.setItem('iss-tracker.graphics', 'basic');
    expect(loadGraphicsLevel(s)).toBe('basic');
  });
  it('copes with blocked storage', () => {
    expect(loadGraphicsLevel(brokenStorage)).toBe('full');
    expect(() => saveGraphicsLevel('basic', brokenStorage)).not.toThrow();
  });
});

describe('effectsFor (F046)', () => {
  it('Basic draws nothing extra', () => {
    expect(effectsFor('basic', { earthSkin: true, dayNight: true })).toEqual(NONE);
  });
  it('Atmosphere draws the glow, shaded by the Sun', () => {
    expect(effectsFor('atmosphere', { earthSkin: true, dayNight: true })).toEqual({ atmosphere: true, sunShaded: true, cityLights: false });
  });
  it('Atmosphere with Day/night off: an even glow, no twilight', () => {
    expect(effectsFor('atmosphere', { earthSkin: true, dayNight: false })).toEqual({ atmosphere: true, sunShaded: false, cityLights: false });
  });
  it('nothing extra on the wireframe globe (Earth skin off)', () => {
    expect(effectsFor('atmosphere', { earthSkin: false, dayNight: true })).toEqual(NONE);
    expect(effectsFor('full', { earthSkin: false, dayNight: true })).toEqual(NONE);
  });
  it('Full adds city lights', () => {
    expect(effectsFor('full', { earthSkin: true, dayNight: true })).toEqual({ atmosphere: true, sunShaded: true, cityLights: true });
  });
  it('Full with Day/night off: no night side, so no city lights', () => {
    expect(effectsFor('full', { earthSkin: true, dayNight: false })).toEqual({ atmosphere: true, sunShaded: false, cityLights: false });
  });
});
