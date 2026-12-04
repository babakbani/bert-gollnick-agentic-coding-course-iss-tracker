// Bulk SGP4 propagation for satellite and debris layers (F015, F016). Pure: runs in a Web
// Worker in the browser and in Node for tests.
import { eciToEcf, gstime, propagate, twoline2satrec, type SatRec } from 'satellite.js';
import { displayRadius } from './displayRadius';

const EARTH_RADIUS_KM = 6371;

export interface TleLines {
  line1: string;
  line2: string;
}

/** Parse TLEs once; broken ones become null so indices stay aligned with the input. */
export function toSatrecs(records: readonly TleLines[]): (SatRec | null)[] {
  return records.map((r) => {
    try {
      const rec = twoline2satrec(r.line1, r.line2);
      return rec.error === 0 && Number.isFinite(rec.no) && rec.no > 0 ? rec : null;
    } catch {
      return null;
    }
  });
}

export interface BatchResult {
  /** Scene positions of the drawn objects, packed: [x0, y0, z0, x1, ...]. */
  positions: Float32Array;
  /** indices[i] = input index of the i-th drawn object (for hover lookups). */
  indices: Int32Array;
  /** Number of drawn objects (objects that failed to propagate are left out). */
  count: number;
}

/**
 * Scene positions of every object at `date`. Earth-fixed frame, matching geo.ts:
 * ECF x to scene +X, ECF z (north) to +Y, ECF y (lon 90E) to -Z; altitude via displayRadius.
 */
export function propagateBatch(satrecs: readonly (SatRec | null)[], date: Date, reuse?: BatchResult): BatchResult {
  const n = satrecs.length;
  const positions = reuse && reuse.positions.length >= n * 3 ? reuse.positions : new Float32Array(n * 3);
  const indices = reuse && reuse.indices.length >= n ? reuse.indices : new Int32Array(n);
  const gmst = gstime(date);
  let count = 0;
  for (let i = 0; i < n; i++) {
    const rec = satrecs[i];
    if (!rec) continue;
    const pv = propagate(rec, date);
    const eci = pv?.position;
    if (!eci || typeof eci !== 'object') continue;
    const ecf = eciToEcf(eci, gmst);
    const dist = Math.hypot(ecf.x, ecf.y, ecf.z);
    if (!Number.isFinite(dist) || dist < EARTH_RADIUS_KM * 0.9) continue;
    const k = displayRadius(dist - EARTH_RADIUS_KM) / dist;
    positions[count * 3] = ecf.x * k;
    positions[count * 3 + 1] = ecf.z * k;
    positions[count * 3 + 2] = -ecf.y * k;
    indices[count] = i;
    count++;
  }
  return { positions, indices, count };
}
