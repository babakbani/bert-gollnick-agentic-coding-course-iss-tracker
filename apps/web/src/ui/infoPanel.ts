import type { IssReading } from '../data/issClient';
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

  return {
    update(r: IssReading) {
      values.lat.textContent = formatLat(r.latitude);
      values.lon.textContent = formatLon(r.longitude);
      values.alt.textContent = formatAltitude(r.altitude);
      values.speed.textContent = formatSpeed(r.velocity);
      values.sun.textContent = formatVisibility(r.visibility);
      values.updated.textContent = formatTime(new Date(r.fetchedAt));
    },
  };
}
