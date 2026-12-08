import { describe, it, expect } from 'vitest';
import css from '../style.css?raw';

// The PNGs as base64 data URLs (Vite's ?inline), so the test needs no Node file APIs.
const files = import.meta.glob<string>('../../public/icons/card-*.png', { query: '?inline', import: 'default', eager: true });
const bytes = (name: string): Uint8Array => {
  const url = files[`../../public/icons/${name}`];
  if (!url) throw new Error(`missing ${name}`);
  return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
};
const u32 = (b: Uint8Array, at: number) => new DataView(b.buffer).getUint32(at);
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe.each([
  'card-satellite.png', 'card-rocket.png', 'card-rock.png',
  'card-dead.png', 'card-wreck.png', 'card-panel.png', 'card-plate.png', 'card-foil.png',
])('%s (F030, F039)', (name) => {
  it('is a 32 x 32 PNG', () => {
    const b = bytes(name);
    expect([...b.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect(u32(b, 16)).toBe(32); // IHDR width
    expect(u32(b, 20)).toBe(32); // IHDR height
  });
  it('is under 4 KB', () => {
    expect(bytes(name).length).toBeLessThan(4096);
  });
});

describe('card picture styles (F030)', () => {
  it('keeps the pixels sharp', () => {
    expect(css).toMatch(/#objectCard img\.card-icon\s*\{[^}]*image-rendering:\s*pixelated/);
  });
  it.each(['dead', 'wreck', 'panel', 'plate', 'foil'])('moves the %s picture (F039)', (kind) => {
    expect(css).toMatch(new RegExp(`#objectCard img\\.card-icon\\.${kind}\\b[^{}]*\\{[^}]*animation:`));
  });
  it('stops the animation for reduced motion', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*#objectCard img\.card-icon\s*\{[^}]*animation:\s*none/);
  });
});
