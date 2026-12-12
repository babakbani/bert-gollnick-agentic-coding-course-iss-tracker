// Graphics menu (F046): levels of Earth realism, each including the one before it.

export type GraphicsLevel = 'basic' | 'atmosphere' | 'full';

export const GRAPHICS_LEVELS: { id: GraphicsLevel; label: string }[] = [
  { id: 'basic', label: 'Basic' },
  { id: 'atmosphere', label: 'Atmosphere' },
  { id: 'full', label: 'Full' },
];
export const DEFAULT_GRAPHICS_LEVEL: GraphicsLevel = 'full';

/** What the scene draws on top of the plain Earth. */
export interface GraphicsEffects {
  /** The glowing shell and the haze at the globe's edge. */
  atmosphere: boolean;
  /** Glow and twilight follow the Sun; false gives an even glow with no twilight tint. */
  sunShaded: boolean;
  /** Lights on the night side (level Full). */
  cityLights: boolean;
}

const KEY = 'iss-tracker.graphics';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export function loadGraphicsLevel(storage: Storage): GraphicsLevel {
  try {
    const v = storage.getItem(KEY);
    return GRAPHICS_LEVELS.some((l) => l.id === v) ? (v as GraphicsLevel) : DEFAULT_GRAPHICS_LEVEL;
  } catch {
    return DEFAULT_GRAPHICS_LEVEL;
  }
}

export function saveGraphicsLevel(level: GraphicsLevel, storage: Storage): void {
  try {
    storage.setItem(KEY, level);
  } catch {
    // storage blocked: the choice still applies for this visit
  }
}

/**
 * The effects to draw for a level and the toolbar buttons. Nothing extra on the wireframe
 * globe (Earth skin off, F040); with Day/night off the Earth has no night side, so the glow
 * is even all round.
 */
export function effectsFor(level: GraphicsLevel, { earthSkin, dayNight }: { earthSkin: boolean; dayNight: boolean }): GraphicsEffects {
  const atmosphere = earthSkin && level !== 'basic';
  const sunShaded = atmosphere && dayNight;
  return { atmosphere, sunShaded, cityLights: sunShaded && level === 'full' };
}
