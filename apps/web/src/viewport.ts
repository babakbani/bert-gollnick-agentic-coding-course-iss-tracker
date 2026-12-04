import { MAX_DISTANCE } from './controls';
import type { LayerKey, Layers } from './layers';

/** Compact (phone) mode: 640 px wide or less, or 500 px tall or less (a phone in landscape). */
export const isCompact = (width: number, height: number): boolean => width <= 640 || height <= 500;

export type HeavyLayer = 'debris' | 'satellites' | 'sky';
/** Graphics-heavy layers that start off in compact mode (F015, F016, F018). */
export const HEAVY_LAYERS: readonly HeavyLayer[] = ['debris', 'satellites', 'sky'];
export const isHeavy = (key: LayerKey): key is HeavyLayer => (HEAVY_LAYERS as readonly LayerKey[]).includes(key);

/**
 * The layers to apply. Outside compact mode: the saved choice. In compact mode: the saved
 * choice for light layers, and a heavy layer only if the user turned it on in compact mode.
 */
export function effectiveLayers(layers: Layers, compact: boolean, compactOn: ReadonlySet<HeavyLayer>): Layers {
  if (!compact) return { ...layers };
  const out = { ...layers };
  for (const key of HEAVY_LAYERS) out[key] = compactOn.has(key);
  return out;
}

export function toggleCompactLayer(compactOn: ReadonlySet<HeavyLayer>, key: LayerKey): Set<HeavyLayer> {
  const next = new Set(compactOn);
  if (!isHeavy(key)) return next;
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

const STORAGE_KEY = 'iss-tracker.compactLayers';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export function loadCompactLayers(storage: Storage): Set<HeavyLayer> {
  try {
    const saved: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(saved)) return new Set();
    return new Set(saved.filter((k): k is HeavyLayer => typeof k === 'string' && isHeavy(k as LayerKey)));
  } catch {
    return new Set();
  }
}

export function saveCompactLayers(compactOn: ReadonlySet<HeavyLayer>, storage: Storage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify([...compactOn]));
  } catch {
    // Storage blocked or full: the choice still holds for this visit.
  }
}

const FOV_DEG = 45; // vertical field of view of the camera in createScene.ts
const FIT_RADIUS = 1.15; // Earth plus the ISS orbit, with a small margin
const BASE_DISTANCE = Math.hypot(4, 1); // length of DEFAULT_CAMERA_POSITION

/** Camera distance at which the globe fits both the width and the height of the view. */
export function defaultCameraDistance(aspect: number): number {
  const halfV = (FOV_DEG / 2) * (Math.PI / 180);
  const halfH = Math.atan(Math.tan(halfV) * aspect);
  const fit = FIT_RADIUS / Math.sin(Math.min(halfV, halfH));
  return Math.min(MAX_DISTANCE, Math.max(BASE_DISTANCE, fit));
}

/** Fewer pixels to draw on phones: cap the device pixel ratio at 1.5 there, 2 elsewhere. */
export const pixelRatioFor = (devicePixelRatio: number, compact: boolean): number =>
  Math.min(devicePixelRatio, compact ? 1.5 : 2);
