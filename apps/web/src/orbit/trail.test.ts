import { describe, it, expect } from 'vitest';
import { createTrail, TRAIL_CAP } from './trail';

describe('trail', () => {
  it('holds 90 minutes of 5 s fixes: 1080 points', () => {
    expect(TRAIL_CAP).toBe(1080);
  });
  it('drops the oldest points first once full', () => {
    const trail = createTrail<number>(1080);
    for (let i = 0; i < 1100; i++) trail.push(i);
    const pts = trail.points();
    expect(pts).toHaveLength(1080);
    expect(pts[0]).toBe(20);
    expect(pts[1079]).toBe(1099);
  });
});
