export type LayerKey = 'iss' | 'astronauts' | 'orbits' | 'earthSkin' | 'dayNight' | 'spacewalk' | 'debris' | 'satellites' | 'sky' | 'altitude' | 'timeZones';
export type Layers = Record<LayerKey, boolean>;

/** Toolbar order (F024): the ISS and its spacewalker first, the crew list last. */
export const LAYER_KEYS: LayerKey[] = ['iss', 'spacewalk', 'orbits', 'earthSkin', 'dayNight', 'timeZones', 'debris', 'satellites', 'sky', 'altitude', 'astronauts'];
export const LAYER_LABELS: Record<LayerKey, string> = {
  iss: 'ISS',
  astronauts: 'Astronauts',
  orbits: 'Orbit',
  earthSkin: 'Earth skin',
  dayNight: 'Day/night',
  spacewalk: 'Spacewalker',
  debris: 'Debris',
  satellites: 'Satellites',
  sky: 'Sky',
  altitude: 'Altitude',
  timeZones: 'Time zones',
};
export const DEFAULT_LAYERS: Readonly<Layers> = Object.freeze({
  iss: true,
  astronauts: true,
  orbits: true,
  earthSkin: true, // off shows the wireframe globe (F040)
  dayNight: true,
  spacewalk: true,
  debris: false, // heavier layers start off (F015, F016)
  satellites: false,
  sky: false,
  altitude: false, // altitude rings (F021)
  timeZones: false, // time zone borders (F027)
});

const STORAGE_KEY = 'iss-tracker.layers';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export const toggleLayer = (state: Layers, key: LayerKey): Layers => ({ ...state, [key]: !state[key] });

export function loadLayers(storage: Storage): Layers {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : {};
    const out: Layers = { ...DEFAULT_LAYERS };
    if (saved && typeof saved === 'object') {
      for (const k of LAYER_KEYS) {
        const v = (saved as Record<string, unknown>)[k];
        if (typeof v === 'boolean') out[k] = v;
      }
    }
    out.earthSkin = true; // the app always starts with the full Earth (F040)
    return out;
  } catch {
    return { ...DEFAULT_LAYERS };
  }
}

export function saveLayers(state: Layers, storage: Storage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage blocked or full: the toggles still work for this visit.
  }
}

/** Light intensities: sun shading with a night side, or an evenly lit Earth. */
export const lightingFor = (dayNight: boolean): { ambient: number; sun: number } =>
  dayNight ? { ambient: 0.25, sun: 2.4 } : { ambient: 2.2, sun: 0 };
