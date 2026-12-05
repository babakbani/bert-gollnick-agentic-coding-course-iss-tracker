import { describe, it, expect } from 'vitest';
import { dotSizeFor } from './debrisSize';

describe('dotSizeFor (F020)', () => {
  it('draws bigger debris dots for bigger radar size bands', () => {
    expect(dotSizeFor('small')).toBe(2);
    expect(dotSizeFor('medium')).toBe(3);
    expect(dotSizeFor('large')).toBe(4.5);
  });
  it('keeps the old 2.5 px for unknown size', () => {
    expect(dotSizeFor(null)).toBe(2.5);
  });
});
