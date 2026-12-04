import { describe, it, expect } from 'vitest';
import { formatAltitude, formatLat, formatLon, formatSpeed, formatTime, formatVisibility } from './format';

describe('format', () => {
  it('formats latitude with 2 decimals and N/S', () => {
    expect(formatLat(51.5074)).toBe('51.51° N');
    expect(formatLat(-33.8688)).toBe('33.87° S');
    expect(formatLat(0)).toBe('0.00° N');
  });
  it('formats longitude with 2 decimals and E/W', () => {
    expect(formatLon(-0.1278)).toBe('0.13° W');
    expect(formatLon(151.2093)).toBe('151.21° E');
  });
  it('formats speed with a thousands separator', () => {
    expect(formatSpeed(27582.448787559)).toBe('27,582 km/h');
  });
  it('formats altitude in whole km', () => {
    expect(formatAltitude(418.01742960966)).toBe('418 km');
    expect(formatAltitude(1234.6)).toBe('1,235 km');
  });
  it('formats visibility', () => {
    expect(formatVisibility('daylight')).toBe('Daylight');
    expect(formatVisibility('eclipsed')).toBe('Eclipsed');
    expect(formatVisibility('foo')).toBe('Unknown');
  });
  it('formats a local time as HH:MM:SS', () => {
    expect(formatTime(new Date(2026, 11, 4, 9, 5, 7))).toBe('09:05:07');
  });
});
