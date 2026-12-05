import { describe, it, expect } from 'vitest';
import { fadeIn, ribbonVertices, taper } from './taper';

const near = (a: number, b: number, eps = 1e-4) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe('taper (F029)', () => {
  it('is full at the ISS end', () => {
    near(taper(4, 5).width, 0.012);
    near(taper(4, 5).opacity, 0.9);
  });
  it('is nothing at the oldest end', () => {
    expect(taper(0, 5)).toEqual({ width: 0, opacity: 0 });
  });
  it('narrows linearly and fades faster in between', () => {
    near(taper(2, 5).width, 0.006);
    near(taper(2, 5).opacity, 0.3182); // 0.9 * 0.5^1.5, computed by hand
  });
  it('gives a single point full width and opacity', () => {
    near(taper(0, 1).width, 0.012);
    near(taper(0, 1).opacity, 0.9);
  });
});

describe('fadeIn (F029)', () => {
  it('reaches full opacity a quarter of the way along', () => {
    expect(fadeIn(0, 9)).toBe(0);
    near(fadeIn(1, 9), 0.4);
    near(fadeIn(2, 9), 0.8);
    near(fadeIn(8, 9), 0.8);
    near(fadeIn(0, 1), 0.8);
  });
});

describe('ribbonVertices (F029)', () => {
  it('puts two vertices across the trail, facing the camera', () => {
    const v = ribbonVertices([[1, 0, 0], [1, 0, -1]], [5, 0, 0], [0.2, 0.2]);
    [1, -0.1, 0].forEach((x, i) => near(v[i]!, x));
    [1, 0.1, 0].forEach((x, i) => near(v[3 + i]!, x));
    expect(v.length).toBe(12);
  });
  it('reuses the previous side for repeated points instead of NaN', () => {
    const v = ribbonVertices([[1, 0, 0], [1, 0, -1], [1, 0, -1]], [5, 0, 0], [0.2, 0.2, 0.2]);
    expect(v.every(Number.isFinite)).toBe(true);
    [1, -0.1, -1].forEach((x, i) => near(v[12 + i]!, x));
  });
  it('collapses both vertices onto the point for width 0', () => {
    const v = ribbonVertices([[1, 0, 0], [1, 0, -1]], [5, 0, 0], [0, 0.2]);
    [1, 0, 0, 1, 0, 0].forEach((x, i) => near(v[i]!, x));
  });
});
