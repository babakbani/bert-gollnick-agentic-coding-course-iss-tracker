import { describe, it, expect } from 'vitest';
import type { PointsMaterial } from 'three';
import { createObjectPoints } from './objectPoints';

describe('createObjectPoints with a colour per dot (F037)', () => {
  it('puts the colours on the geometry and lets them show unchanged', () => {
    const dots = createObjectPoints('#e0705f', 2.5, true, true);
    dots.update(new Float32Array([1, 0, 0, 0, 1, 0]), 2, new Float32Array([2, 3]), new Float32Array([1, 0, 0, 0, 1, 0]));
    const material = dots.points.material as PointsMaterial;
    expect(Array.from(dots.points.geometry.getAttribute('color').array)).toEqual([1, 0, 0, 0, 1, 0]);
    expect(material.vertexColors).toBe(true);
    expect(material.color.getHexString()).toBe('ffffff'); // three.js multiplies the two colours
  });

  it('keeps one colour for the whole layer by default', () => {
    const material = createObjectPoints('#7ab8ff').points.material as PointsMaterial;
    expect(material.vertexColors).toBe(false);
    expect(material.color.getHexString()).toBe('7ab8ff');
  });
});

describe('moving dots in place (F045)', () => {
  it('keeps the same position attribute and writes the new numbers into it', () => {
    const dots = createObjectPoints('#e0705f');
    dots.update(new Float32Array([1, 0, 0, 0, 1, 0]), 2);
    const before = dots.points.geometry.getAttribute('position');
    dots.move((out) => out.set([2, 0, 0, 0, 3, 0]));
    const after = dots.points.geometry.getAttribute('position');
    expect(after).toBe(before);
    expect(Array.from(after.array)).toEqual([2, 0, 0, 0, 3, 0]);
  });
});
