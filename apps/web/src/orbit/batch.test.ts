import { describe, it, expect } from 'vitest';
import { propagateBatch, toSatrecs } from './batch';
import { latLonToVector3 } from '../geo';
import { displayRadius } from './displayRadius';

const ISS = {
  line1: '1 25544U 98067A   26338.03763307  .00006892  00000+0  12990-3 0  9999',
  line2: '2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087',
};
const BROKEN = { line1: '1 garbage', line2: '2 garbage' };
const AT = new Date(1796387446 * 1000); // wheretheiss.at reference fix (F007)

describe('propagateBatch', () => {
  it('places the ISS within 0.01 of the reference position, on the display scale', () => {
    const { positions, count } = propagateBatch(toSatrecs([ISS]), AT);
    expect(count).toBe(1);
    const ref = latLonToVector3(-0.68865057183764, 96.626317588207, 0, displayRadius(418.01742960966));
    const d = Math.hypot(positions[0]! - ref.x, positions[1]! - ref.y, positions[2]! - ref.z);
    expect(d).toBeLessThan(0.01);
  });

  it('skips a broken TLE without throwing and reports which records are drawn', () => {
    const { count, indices } = propagateBatch(toSatrecs([BROKEN, ISS]), AT);
    expect(count).toBe(1);
    expect(Array.from(indices.slice(0, count))).toEqual([1]);
  });

  it('propagates 2,700 objects in under 500 ms', () => {
    const recs = toSatrecs(Array.from({ length: 2700 }, () => ISS));
    const t0 = performance.now();
    const { count } = propagateBatch(recs, AT);
    expect(count).toBe(2700);
    expect(performance.now() - t0).toBeLessThan(500);
  });

  it('reuses the output buffers it is given', () => {
    const recs = toSatrecs([ISS]);
    const first = propagateBatch(recs, AT);
    const second = propagateBatch(recs, new Date(AT.getTime() + 1000), first);
    expect(second.positions).toBe(first.positions);
  });
});
