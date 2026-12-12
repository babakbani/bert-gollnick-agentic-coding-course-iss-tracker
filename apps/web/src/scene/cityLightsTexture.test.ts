import { describe, it, expect } from 'vitest';

// The night picture as a base64 data URL (Vite's ?inline), so the test needs no Node file APIs.
const files = import.meta.glob<string>('../../public/textures/earth_city_lights.jpg', { query: '?inline', import: 'default' });

async function load() {
  const loader = Object.values(files)[0];
  if (!loader) throw new Error('earth_city_lights.jpg is missing');
  const url = await loader();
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

describe('City lights picture (F046)', () => {
  it('is a 3600 x 1800 JPEG under 1.2 MB', async () => {
    const b = await load();
    expect([...b.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(jpegSize(b)).toEqual({ width: 3600, height: 1800 });
    expect(b.length).toBeLessThan(1_200_000);
  });
  it('is NASA Black Marble 2016 BlackMarble_2016_01deg.jpg, unchanged', async () => {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await load()));
    const hex = [...hash].map((x) => x.toString(16).padStart(2, '0')).join('');
    expect(hex).toBe('d87de751a264e4f8ff69c68de5dab9606daee87a6f15ae743c93200743bd7ec1');
  });
});
