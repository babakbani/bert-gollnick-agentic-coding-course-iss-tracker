// Satellite groups offered in the picker (F016). Ids must match the API allow-list (F014).
export type SatelliteGroupId = 'brightest' | 'gps' | 'oneweb' | 'starlink' | 'active';

export const SATELLITE_GROUPS: { id: SatelliteGroupId; label: string }[] = [
  { id: 'brightest', label: 'Brightest' },
  { id: 'gps', label: 'GPS' },
  { id: 'oneweb', label: 'OneWeb' },
  { id: 'starlink', label: 'Starlink' },
  { id: 'active', label: 'All active' },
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
