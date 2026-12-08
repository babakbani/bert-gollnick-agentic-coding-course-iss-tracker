import { describe, it, expect } from 'vitest';

// The picture as a base64 data URL (Vite's ?inline), so the test needs no Node file APIs.
const files = import.meta.glob<string>('../../public/textures/earth_blue_marble.jpg', { query: '?inline', import: 'default' });

async function load() {
  const url = await Object.values(files)[0]!();
  return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
}

/** Width and height from the JPEG's frame header (SOF0 to SOF2). */
function jpegSize(b: Uint8Array) {
  const view = new DataView(b.buffer);
  for (let i = 2; i < b.length; i += 2 + view.getUint16(i + 2)) {
    if (b[i + 1]! >= 0xc0 && b[i + 1]! <= 0xc2) return { width: view.getUint16(i + 7), height: view.getUint16(i + 5) };
  }
  throw new Error('no frame header');
}

describe('Earth picture (F043)', () => {
  it('regression: is not the file with the damaged right edge (a gray line at 180 degrees)', async () => {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await load()));
    const hex = [...hash].map((x) => x.toString(16).padStart(2, '0')).join('');
    expect(hex).not.toBe('16002ce631925ee643bc50b405abca63e8b4eab8d9e0505b57f0f1dc3ac0f8c7');
  });
  it('is a 3840 x 1920 JPEG under 1.2 MB', async () => {
    const b = await load();
    expect([...b.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(jpegSize(b)).toEqual({ width: 3840, height: 1920 });
    expect(b.length).toBeLessThan(1_200_000);
  });
});
