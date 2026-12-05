import type { IssReading } from '../data/issClient';
import { formatSimTime } from '../simClock';
import { formatAltitude, formatLat, formatLon, formatSpeed, formatTime, formatVisibility } from './format';

const FIELDS = [
  ['lat', 'Latitude'],
  ['lon', 'Longitude'],
  ['alt', 'Altitude'],
  ['speed', 'Speed'],
  ['sun', 'Sunlight'],
  ['updated', 'Last updated'],
] as const;

/** Info panel: builds the rows once, then updates their text in place. */
export function createInfoPanel(container: HTMLElement) {
  const dl = document.createElement('dl');
  const values = {} as Record<(typeof FIELDS)[number][0], HTMLElement>;
  for (const [key, label] of FIELDS) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = '...';
    values[key] = dd;
    const cell = document.createElement('div'); // div wrappers are valid in <dl>; they let the strip reflow
    cell.className = 'cell';
    cell.append(dt, dd);
    dl.append(cell);
  }
  container.append(dl);

  const updatedLabel = values.updated.previousElementSibling as HTMLElement;
  return {
    /** Position worked out from the TLE at a simulated time (F028). */
    simulate(p: { lat: number; lon: number; alt: number; speedKmh: number | null; eclipsed: boolean }, at: Date) {
      values.lat.textContent = formatLat(p.lat);
      values.lon.textContent = formatLon(p.lon);
      values.alt.textContent = formatAltitude(p.alt);
      values.speed.textContent = p.speedKmh == null ? '...' : formatSpeed(p.speedKmh);
      values.sun.textContent = formatVisibility(p.eclipsed ? 'eclipsed' : 'daylight');
      updatedLabel.textContent = 'Simulated';
      values.updated.textContent = formatSimTime(at).replace('Simulated ', '');
    },
    update(r: IssReading) {
      updatedLabel.textContent = 'Last updated';
      values.lat.textContent = formatLat(r.latitude);
      values.lon.textContent = formatLon(r.longitude);
      values.alt.textContent = formatAltitude(r.altitude);
      values.speed.textContent = formatSpeed(r.velocity);
      values.sun.textContent = formatVisibility(r.visibility);
      values.updated.textContent = formatTime(new Date(r.fetchedAt));
    },
  };
}
