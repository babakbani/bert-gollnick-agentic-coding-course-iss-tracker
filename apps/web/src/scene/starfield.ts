import { BufferGeometry, Float32BufferAttribute, Points, PointsMaterial } from 'three';

export type RandomSource = () => number;

/** Small deterministic PRNG (mulberry32): same seed, same sequence. Returns values in [0, 1). */
export function createSeededRandom(seed: number): RandomSource {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Star positions spread uniformly over a sphere of `radius` scene units.
 * Pure (no three.js objects), so it is unit-testable. Returns [x0, y0, z0, x1, ...].
 */
export function generateStarPositions(
  count: number,
  radius: number,
  random: RandomSource,
): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = 2 * random() - 1; // uniform in [-1, 1] gives uniform area on the sphere
    const theta = 2 * Math.PI * random();
    const ring = Math.sqrt(1 - y * y);
    positions[i * 3] = radius * ring * Math.cos(theta);
    positions[i * 3 + 1] = radius * y;
    positions[i * 3 + 2] = radius * ring * Math.sin(theta);
  }
  return positions;
}

/** three.js points object for a starfield. */
export function createStarfield(count = 3000, radius = 50, seed = 1): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(generateStarPositions(count, radius, createSeededRandom(seed)), 3),
  );
  const material = new PointsMaterial({ color: 0xffffff, size: 0.12, sizeAttenuation: true });
  return new Points(geometry, material);
}
