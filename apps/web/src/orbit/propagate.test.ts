import { describe, it, expect } from 'vitest';
import { predictOrbit, propagateAt } from './propagate';

const TLE = {
  line1: '1 25544U 98067A   26338.03763307  .00006892  00000+0  12990-3 0  9999',
  line2: '2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087',
};
// Independent reference: wheretheiss.at reported this position at Unix time 1796387446.
const REF = { lat: -0.68865057183764, lon: 96.626317588207, alt: 418.01742960966 };

/** Surface distance (haversine, Earth radius 6371 km) plus altitude difference, in km. */
function distanceKm(a: { lat: number; lon: number; alt: number }, b: typeof a): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  const ground = 2 * 6371 * Math.asin(Math.sqrt(h));
  return Math.hypot(ground, b.alt - a.alt);
}

describe('propagate', () => {
  it('is within 50 km of the independent reference position', () => {
    const p = propagateAt(TLE, new Date(1796387446 * 1000));
    expect(distanceKm(p, REF)).toBeLessThan(50);
  });

  // Geodetic altitude varies by about 30 km over an orbit because the Earth is flattened
  // (equatorial radius 21 km larger than polar). Measured range for this TLE: about 410 to 441 km.
  it('keeps altitude between 400 and 450 km over one orbit', () => {
    for (const p of predictOrbit(TLE, new Date(1796387446 * 1000), 92, 30)) {
      expect(p.alt).toBeGreaterThan(400);
      expect(p.alt).toBeLessThan(450);
    }
  });

  it('returns 185 samples for 92 minutes every 30 s', () => {
    expect(predictOrbit(TLE, new Date(1796387446 * 1000), 92, 30)).toHaveLength(185);
  });

  it('throws on an invalid TLE', () => {
    expect(() => propagateAt({ line1: 'x', line2: 'y' }, new Date())).toThrow();
  });
});
