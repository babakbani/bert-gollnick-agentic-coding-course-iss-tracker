import { describe, it, expect } from 'vitest';
import { groupByCraft } from './groupByCraft';

describe('groupByCraft', () => {
  it('puts ISS first, then other craft alphabetically, keeping name order', () => {
    const groups = groupByCraft([
      { name: 'Li Cong', craft: 'Tiangong' },
      { name: 'A', craft: 'ISS' },
      { name: 'Z', craft: 'Axiom' },
      { name: 'B', craft: 'ISS' },
    ]);
    expect(groups).toEqual([
      { craft: 'ISS', names: ['A', 'B'] },
      { craft: 'Axiom', names: ['Z'] },
      { craft: 'Tiangong', names: ['Li Cong'] },
    ]);
  });
});

describe('browser never calls Open Notify directly', () => {
  it('no source file in apps/web/src mentions open-notify.org', () => {
    const sources = import.meta.glob(['../**/*.{ts,css}', '!../**/*.test.ts', '../../index.html'], {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
    expect(Object.keys(sources).length).toBeGreaterThan(5);
    for (const [file, text] of Object.entries(sources)) {
      expect(text, file).not.toContain('open-notify.org');
    }
  });
});
