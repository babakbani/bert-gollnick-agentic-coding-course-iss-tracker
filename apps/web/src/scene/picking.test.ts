import { describe, it, expect } from 'vitest';
import { isBehindEarth, nearestScreenPoint, placeCard } from './picking';

describe('nearestScreenPoint', () => {
  const xy = new Float32Array([100, 100, 104, 100, 300, 300, Number.NaN, Number.NaN]);
  it('picks the closest point within the radius', () => {
    expect(nearestScreenPoint(xy, 4, { x: 103, y: 100 }, 6)).toBe(1);
  });
  it('returns null when nothing is close enough', () => {
    expect(nearestScreenPoint(xy, 4, { x: 200, y: 200 }, 6)).toBeNull();
  });
  it('ignores hidden (NaN) points', () => {
    const hidden = new Float32Array([Number.NaN, Number.NaN, 50, 50]);
    expect(nearestScreenPoint(hidden, 2, { x: 50, y: 52 }, 6)).toBe(1);
  });
});

describe('isBehindEarth', () => {
  const camera = { x: 4, y: 0, z: 0 };
  it('is true for a point on the far side of the globe', () => {
    expect(isBehindEarth(camera, { x: -1.3, y: 0, z: 0 })).toBe(true);
  });
  it('is false for a point on the near side or off to the side', () => {
    expect(isBehindEarth(camera, { x: 1.3, y: 0, z: 0 })).toBe(false);
    expect(isBehindEarth(camera, { x: 0, y: 1.5, z: 0 })).toBe(false);
  });
});

describe('placeCard', () => {
  const viewport = { width: 1000, height: 800 };
  const card = { width: 260, height: 90 };
  it('puts the card to the lower right of the pointer by default', () => {
    expect(placeCard({ x: 100, y: 100 }, card, viewport)).toEqual({ left: 116, top: 116 });
  });
  it('flips left near the right edge and up near the bottom edge', () => {
    expect(placeCard({ x: 900, y: 760 }, card, viewport)).toEqual({ left: 900 - 16 - 260, top: 760 - 16 - 90 });
  });
});
