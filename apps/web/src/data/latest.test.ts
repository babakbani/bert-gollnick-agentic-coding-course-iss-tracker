import { describe, it, expect } from 'vitest';
import { createLatest } from './latest';

describe('createLatest (F038)', () => {
  it('only the last one started is current, whichever finishes first', () => {
    const latest = createLatest();
    const a = latest.start();
    expect(latest.isCurrent(a)).toBe(true);
    const b = latest.start();
    expect(latest.isCurrent(b)).toBe(true);
    expect(latest.isCurrent(a)).toBe(false);
    expect(latest.isCurrent(b)).toBe(true);
  });
});
