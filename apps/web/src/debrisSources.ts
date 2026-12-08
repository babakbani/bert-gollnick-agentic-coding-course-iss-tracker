// Debris clouds offered in the picker, each with its own colour (F037).
// The API's `debris` group holds all four clouds together; choosing one filters in the browser.
export type DebrisCloudId = 'fengyun-1c' | 'cosmos-2251' | 'iridium-33' | 'cosmos-1408';
export type DebrisSourceId = 'all' | DebrisCloudId;

export const DEBRIS_CLOUDS: { id: DebrisCloudId; label: string; prefix: string; token: string }[] = [
  { id: 'fengyun-1c', label: 'Fengyun 1C (2007)', prefix: 'FENGYUN 1C', token: '--debris' },
  { id: 'cosmos-2251', label: 'Cosmos 2251 (2009)', prefix: 'COSMOS 2251', token: '--debris-cosmos-2251' },
  { id: 'iridium-33', label: 'Iridium 33 (2009)', prefix: 'IRIDIUM 33', token: '--debris-iridium-33' },
  { id: 'cosmos-1408', label: 'Cosmos 1408 (2021)', prefix: 'COSMOS 1408', token: '--debris-cosmos-1408' },
];
/** The picker's choices. `token` is the CSS colour token; "All debris" has none of its own. */
export const DEBRIS_SOURCES: { id: DebrisSourceId; label: string; token: string | null }[] = [
  { id: 'all', label: 'All debris', token: null },
  ...DEBRIS_CLOUDS.map(({ id, label, token }) => ({ id, label, token })),
];
const DEFAULT_SOURCE: DebrisSourceId = 'all';

/** The cloud an object belongs to, by its catalogue name; null when it is none of the four. */
export function debrisSource(name: string): DebrisCloudId | null {
  const upper = name.toUpperCase();
  return DEBRIS_CLOUDS.find((c) => upper.startsWith(c.prefix))?.id ?? null;
}

export function filterDebris<T extends { name: string }>(objects: T[], id: DebrisSourceId): T[] {
  return id === 'all' ? objects : objects.filter((o) => debrisSource(o.name) === id);
}

const KEY = 'iss-tracker.debris-source';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export function loadDebrisSource(storage: Storage): DebrisSourceId {
  try {
    const v = storage.getItem(KEY);
    return DEBRIS_SOURCES.find((s) => s.id === v)?.id ?? DEFAULT_SOURCE;
  } catch {
    return DEFAULT_SOURCE;
  }
}

export function saveDebrisSource(id: DebrisSourceId, storage: Storage): void {
  try {
    storage.setItem(KEY, id);
  } catch {
    // storage blocked: the choice still applies for this visit
  }
}
