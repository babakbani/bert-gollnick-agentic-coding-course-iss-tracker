import { describe, it, expect } from 'vitest';
import { createSeededRandom, generateStarPositions } from './starfield';

describe('generateStarPositions', () => {
  it('returns three numbers per star', () => {
    const positions = generateStarPositions(500, 50, createSeededRandom(42));
    expect(positions.length).toBe(1500);
  });

  it('places every star on the sphere of the given radius', () => {
    const p = generateStarPositions(500, 50, createSeededRandom(42));
    for (let i = 0; i < p.length; i += 3) {
      const d = Math.hypot(p[i]!, p[i + 1]!, p[i + 2]!);
      expect(d).toBeCloseTo(50, 3);
    }
  });

  it('gives the same positions for the same seed', () => {
    const a = generateStarPositions(100, 50, createSeededRandom(7));
    const b = generateStarPositions(100, 50, createSeededRandom(7));
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it('gives different positions for different seeds', () => {
    const a = generateStarPositions(100, 50, createSeededRandom(7));
    const b = generateStarPositions(100, 50, createSeededRandom(8));
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });
});

describe('createSeededRandom', () => {
  it('returns numbers in [0, 1)', () => {
    const random = createSeededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const n = random();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});
