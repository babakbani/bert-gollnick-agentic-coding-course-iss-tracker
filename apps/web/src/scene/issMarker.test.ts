import { describe, it, expect } from 'vitest';
import svg from '../../public/icons/iss.svg?raw';
import { ISS_MARKER_SIZE } from './issMarker';

/** Left edges of the panels with this fill colour. */
const panels = (fill: string) =>
  [...svg.matchAll(/<rect x="(\d+)"[^>]*width="8"[^>]*fill="(#[0-9a-f]{6})"/g)].filter((m) => m[2] === fill).map((m) => Number(m[1]));

describe('ISS icon (F044)', () => {
  it('is drawn at 256 px on a 128 x 128 area', () => {
    expect(svg).toContain('width="256"');
    expect(svg).toContain('height="256"');
    expect(svg).toContain('viewBox="0 0 128 128"');
  });
  it('has eight dark and eight orange panels, placed evenly around the centre', () => {
    expect(panels('#a79c8c')).toEqual([4, 14, 26, 36, 84, 94, 106, 116]);
    expect(panels('#f2942e')).toEqual([4, 14, 26, 36, 84, 94, 106, 116]);
  });
  it('is a pure drawing that loads nothing else', () => {
    expect(svg).not.toMatch(/<image|<script|href/);
  });
  it('is shown a little larger than before', () => {
    expect(ISS_MARKER_SIZE).toBe(0.15);
  });
});
