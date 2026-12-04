import { describe, it, expect } from 'vitest';
import { latLonToVector3, EARTH_RADIUS_KM } from './geo.js';

describe('latLonToVector3', () => {
  it('puts lat 0, lon 0 on +Z', () => {
    const v = latLonToVector3(0, 0);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(1);
  });

  it('puts the north pole on +Y', () => {
    const v = latLonToVector3(90, 0);
    expect(v.y).toBeCloseTo(1);
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(0);
  });

  it('puts lon 90E on +X', () => {
    expect(latLonToVector3(0, 90).x).toBeCloseTo(1);
  });

  it('scales the radius with altitude', () => {
    const v = latLonToVector3(10, 20, EARTH_RADIUS_KM, 2); // altitude of one Earth radius
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(4);
  });

  it('rejects latitudes outside -90..90', () => {
    expect(() => latLonToVector3(91, 0)).toThrow(RangeError);
  });
});
