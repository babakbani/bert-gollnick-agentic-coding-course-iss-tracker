import { describe, it, expect } from 'vitest';
import { hideOverlappingLabels, ringsFor, silhouetteCircle } from './altitudeRings';

describe('silhouetteCircle (F021)', () => {
  it('finds where a sphere appears to end, seen from a distance', () => {
    const a = silhouetteCircle(2, 4)!;
    expect(a.offset).toBeCloseTo(1, 3);
    expect(a.radius).toBeCloseTo(1.7321, 3);
    const b = silhouetteCircle(1, 10)!;
    expect(b.offset).toBeCloseTo(0.1, 4);
    expect(b.radius).toBeCloseTo(0.99499, 4);
  });
  it('is null when the camera is on or inside that shell', () => {
    expect(silhouetteCircle(2, 2)).toBeNull();
    expect(silhouetteCircle(2, 1.5)).toBeNull();
  });
});

describe('ringsFor (F021)', () => {
  it('lists the ISS, 800 km and 2,000 km rings', () => {
    expect(ringsFor(418, false)).toEqual([
      { altKm: 418, label: 'ISS 418 km', iss: true },
      { altKm: 800, label: '800 km', iss: false },
      { altKm: 2000, label: '2,000 km', iss: false },
    ]);
  });
  it('adds GPS and GEO while satellites are shown', () => {
    expect(ringsFor(418, true).slice(3)).toEqual([
      { altKm: 20200, label: 'GPS 20,200 km', iss: false },
      { altKm: 35786, label: 'GEO 35,786 km', iss: false },
    ]);
  });
});

describe('hideOverlappingLabels (F021)', () => {
  it('hides the lower-priority label when two are closer than 14 px', () => {
    expect(hideOverlappingLabels([{ x: 500, y: 100 }, { x: 500, y: 108 }, { x: 500, y: 200 }])).toEqual([true, false, true]);
  });
  it('compares only against labels that stay visible', () => {
    expect(hideOverlappingLabels([{ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 0, y: 20 }])).toEqual([true, false, true]);
  });
});
