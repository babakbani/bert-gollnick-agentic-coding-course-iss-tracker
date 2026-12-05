import { describe, it, expect } from 'vitest';
import { toolbarNeedsOwnRow } from './headerLayout';

describe('toolbarNeedsOwnRow (F034)', () => {
  it('regression: a 1,424 px window cannot fit the toolbar beside the title and time', () => {
    expect(toolbarNeedsOwnRow(1424, 1175, 290)).toBe(true); // starts at 124.5 px
  });
  it('keeps one row on a wide window', () => {
    expect(toolbarNeedsOwnRow(2560, 1175, 290)).toBe(false); // starts at 692.5 px
  });
  it('fits exactly at the gap edge', () => {
    expect(toolbarNeedsOwnRow(1772, 1176, 282)).toBe(false); // 298 = 282 + 16
    expect(toolbarNeedsOwnRow(1770, 1176, 282)).toBe(true); // 297
  });
  it('uses the given gap', () => {
    expect(toolbarNeedsOwnRow(1424, 1175, 290, 0)).toBe(true);
    expect(toolbarNeedsOwnRow(1000, 400, 290, 0)).toBe(false); // starts at 300
  });
});
