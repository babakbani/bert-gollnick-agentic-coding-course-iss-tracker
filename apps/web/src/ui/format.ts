const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const pad = (n: number) => String(n).padStart(2, '0');

export const formatLat = (lat: number): string => `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}`;
export const formatLon = (lon: number): string => `${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
export const formatSpeed = (kmh: number): string => `${whole.format(kmh)} km/h`;
export const formatAltitude = (km: number): string => `${whole.format(km)} km`;

export function formatVisibility(v: string): string {
  if (v === 'daylight') return 'Daylight';
  if (v === 'eclipsed') return 'Eclipsed';
  return 'Unknown';
}

/** Local time as HH:MM:SS. */
export const formatTime = (d: Date): string =>
  `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
