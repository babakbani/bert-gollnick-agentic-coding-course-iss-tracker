// Time zones layer (F027): pure helpers for the borders and labels. No three.js, no DOM.
import { latLonToVector3 } from './geo';

export interface Zone {
  offset: number; // hours from UTC, e.g. 5.75
  anchor: [lon: number, lat: number];
  area: number; // of the largest polygon, used to rank overlapping labels
  rings: number[][]; // flat [lon, lat, lon, lat, ...]
}
export interface TimeZoneData {
  zones: Zone[];
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "UTC", "UTC+2", "UTC-3:30", "UTC+5:45". */
export function formatOffset(hours: number): string {
  if (hours === 0) return 'UTC';
  const sign = hours > 0 ? '+' : '-';
  const total = Math.round(Math.abs(hours) * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `UTC${sign}${h}${m ? `:${pad(m)}` : ''}`;
}

/** "UTC+2 · 14:05": the offset and the 24-hour local time at `date`. */
export function zoneLabel(hours: number, date: Date): string {
  const minutesOfDay = Math.floor(date.getTime() / 60000) + Math.round(hours * 60);
  const m = ((minutesOfDay % 1440) + 1440) % 1440;
  return `${formatOffset(hours)} · ${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Line segment end points (x, y, z, x, y, z per segment) for one ring, closed if it is not already. */
export function ringToSegments(flat: number[], radius: number): number[] {
  const n = flat.length / 2;
  const closed = n > 1 && flat[0] === flat[2 * n - 2] && flat[1] === flat[2 * n - 1];
  const count = closed ? n - 1 : n;
  const pts = Array.from({ length: count }, (_, i) => latLonToVector3(flat[2 * i + 1]!, flat[2 * i]!, 0, radius));
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % count]!;
    out.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  return out;
}

/** True when a point on the sphere is on the side facing the camera (not behind the globe). */
export function facesCamera(p: readonly number[], camera: readonly number[]): boolean {
  const pp = p[0]! * p[0]! + p[1]! * p[1]! + p[2]! * p[2]!;
  return p[0]! * camera[0]! + p[1]! * camera[1]! + p[2]! * camera[2]! > pp;
}

export function parseTimeZones(data: unknown): TimeZoneData {
  const zones = (data as { zones?: unknown })?.zones;
  if (!Array.isArray(zones)) throw new Error('time zone data has no zones');
  for (const z of zones as Zone[]) {
    if (typeof z.offset !== 'number' || !Array.isArray(z.anchor) || !Array.isArray(z.rings)) throw new Error('bad time zone entry');
  }
  return { zones: zones as Zone[] };
}
