import { describe, it, expect } from 'vitest';
import { latLonToVector3 } from './geo';

// Expected values are hard-coded, never computed with the same formula as the code.
const R = 2;

describe('latLonToVector3', () => {
  it('puts lat 0, lon 0 on +X', () => {
    const v = latLonToVector3(0, 0, 0, R);
    expect(v.x).toBeCloseTo(2);
    expect(v.y).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(0);
  });

  it('puts the North Pole on +Y', () => {
    const v = latLonToVector3(90, 0, 0, R);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(2);
    expect(v.z).toBeCloseTo(0);
  });

  it('puts lat 0, lon 90E on -Z', () => {
    const v = latLonToVector3(0, 90, 0, R);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(-2);
  });

  it('puts lat 0, lon 180 on -X', () => {
    expect(latLonToVector3(0, 180, 0, R).x).toBeCloseTo(-2);
  });

  it('doubles the radius at an altitude of 6371 km', () => {
    const v = latLonToVector3(0, 0, 6371, R);
    expect(v.x).toBeCloseTo(4);
  });

  it('handles a mid-latitude point', () => {
    // lat 30, lon -45, R 2: x = 2*cos30*cos45, y = 2*sin30, z = 2*cos30*sin45
    const v = latLonToVector3(30, -45, 0, R);
    expect(v.x).toBeCloseTo(1.224745, 5);
    expect(v.y).toBeCloseTo(1, 5);
    expect(v.z).toBeCloseTo(1.224745, 5);
  });

  it('wraps longitude: lon 270 is the same point as lon -90 (on +Z)', () => {
    const v = latLonToVector3(0, 270, 0, R);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(2);
    const w = latLonToVector3(0, -90, 0, R);
    expect(w.z).toBeCloseTo(2);
  });

  it('rejects latitudes outside -90..90', () => {
    expect(() => latLonToVector3(91, 0)).toThrow(RangeError);
  });
});
