import { describe, it, expect } from 'vitest';
import { facesCamera, formatOffset, parseTimeZones, ringToSegments, zoneLabel } from './timeZones';

const AT_1205 = new Date(Date.UTC(2026, 11, 5, 12, 5));

describe('formatOffset (F027)', () => {
  it('writes whole, half and quarter hours', () => {
    expect(formatOffset(2)).toBe('UTC+2');
    expect(formatOffset(-3.5)).toBe('UTC-3:30');
    expect(formatOffset(5.75)).toBe('UTC+5:45');
    expect(formatOffset(0)).toBe('UTC');
  });
});

describe('zoneLabel (F027)', () => {
  it('adds the local time', () => {
    expect(zoneLabel(2, AT_1205)).toBe('UTC+2 · 14:05');
    expect(zoneLabel(-5, AT_1205)).toBe('UTC-5 · 07:05');
    expect(zoneLabel(5.75, AT_1205)).toBe('UTC+5:45 · 17:50');
  });
  it('wraps past midnight', () => {
    expect(zoneLabel(12, new Date(Date.UTC(2026, 11, 5, 23, 30)))).toBe('UTC+12 · 11:30');
  });
});

describe('ringToSegments (F027)', () => {
  it('closes an open ring and follows the project convention', () => {
    const seg = ringToSegments([0, 0, 90, 0, 0, 90], 1);
    expect(seg.length).toBe(18); // 3 segments x 2 points x 3 numbers
    const near = (i: number, v: number[]) => v.forEach((x, k) => expect(Math.abs(seg[i * 3 + k]! - x)).toBeLessThan(1e-9));
    near(0, [1, 0, 0]);
    near(1, [0, 0, -1]); // lon 90E is -Z
  });
  it('does not add a zero-length closing segment to an already closed ring', () => {
    expect(ringToSegments([0, 0, 90, 0, 0, 90, 0, 0], 1).length).toBe(18);
  });
});

describe('facesCamera (F027)', () => {
  it('is true on the near side and false behind the globe', () => {
    expect(facesCamera([1, 0, 0], [5, 0, 0])).toBe(true);
    expect(facesCamera([-1, 0, 0], [5, 0, 0])).toBe(false);
  });
});

describe('parseTimeZones (F027)', () => {
  it('rejects data without zones', () => {
    expect(() => parseTimeZones({ source: 'x' })).toThrow();
  });
  it('accepts a minimal valid file', () => {
    const d = parseTimeZones({ zones: [{ offset: 1, anchor: [15, 10], area: 3, rings: [[0, 0, 1, 0, 1, 1]] }] });
    expect(d.zones[0]!.offset).toBe(1);
  });
});
