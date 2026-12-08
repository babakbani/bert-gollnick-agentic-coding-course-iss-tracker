// Satellite groups offered in the picker (F016). Ids must match the API allow-list (F014).
export type SatelliteGroupId = 'brightest' | 'gps' | 'oneweb' | 'starlink' | 'active';

export type SatelliteKind = 'starlink' | 'oneweb' | 'gps' | 'other';

/** Kinds of satellite with their own colour (F038). `other` is everything without a matching name. */
export const SATELLITE_KINDS: { id: SatelliteKind; prefixes: string[]; token: string }[] = [
  { id: 'other', prefixes: [], token: '--satellite' },
  { id: 'gps', prefixes: ['GPS ', 'NAVSTAR'], token: '--satellite-gps' },
  { id: 'oneweb', prefixes: ['ONEWEB'], token: '--satellite-oneweb' },
  { id: 'starlink', prefixes: ['STARLINK'], token: '--satellite-starlink' },
];

/** The kind of satellite, by its catalogue name. */
export function satelliteKind(name: string): SatelliteKind {
  const upper = name.toUpperCase();
  return SATELLITE_KINDS.find((k) => k.prefixes.some((p) => upper.startsWith(p)))?.id ?? 'other';
}

/** `tokens` are the colours of the dots in the group, shown in the menu (F038). */
export const SATELLITE_GROUPS: { id: SatelliteGroupId; label: string; tokens: string[] }[] = [
  { id: 'brightest', label: 'Visible by eye', tokens: ['--satellite'] },
  { id: 'gps', label: 'GPS', tokens: ['--satellite-gps'] },
  { id: 'oneweb', label: 'OneWeb', tokens: ['--satellite-oneweb'] },
  { id: 'starlink', label: 'Starlink', tokens: ['--satellite-starlink'] },
  { id: 'active', label: 'All active', tokens: SATELLITE_KINDS.map((k) => k.token) },
];
export const DEFAULT_GROUP: SatelliteGroupId = 'brightest';

const KEY = 'iss-tracker.satellite-group';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export function loadGroup(storage: Storage): SatelliteGroupId {
  try {
    const v = storage.getItem(KEY);
    return SATELLITE_GROUPS.some((g) => g.id === v) ? (v as SatelliteGroupId) : DEFAULT_GROUP;
  } catch {
    return DEFAULT_GROUP;
  }
}

export function saveGroup(id: SatelliteGroupId, storage: Storage): void {
  try {
    storage.setItem(KEY, id);
  } catch {
    // storage blocked: the choice still applies for this visit
  }
}
