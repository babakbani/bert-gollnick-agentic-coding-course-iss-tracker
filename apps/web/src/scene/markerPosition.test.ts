import { describe, it, expect } from 'vitest';
import { markerPosition } from './markerPosition';

describe('markerPosition', () => {
  it('matches geo.ts for the F003 fixture (R 1, no exaggeration)', () => {
    const v = markerPosition(-0.68865057183764, 96.626317588207, 418.01742960966, { radius: 1, altitudeScale: 1 });
    expect(v.x).toBeCloseTo(-0.123, 4);
    expect(v.y).toBeCloseTo(-0.0128, 4);
    expect(v.z).toBeCloseTo(-1.0584, 4);
  });

  it('exaggerates altitude 5x: 418 km becomes a radius of about 1.328', () => {
    const v = markerPosition(0, 0, 418.01742960966, { radius: 1, altitudeScale: 5 });
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(1.328, 3);
  });
});
