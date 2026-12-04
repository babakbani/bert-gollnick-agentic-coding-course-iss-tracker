// Every body in the Sky layer (F018) with its sub-point at `date`.
import { subsolarPoint } from '../sun';
import { moonRaDec } from './moon';
import { planetRaDec, PLANETS } from './planets';
import { raDecToSubPoint } from './subPoint';

export interface SkyBody {
  name: string;
  lat: number;
  lon: number;
}

export function skyBodies(date: Date): SkyBody[] {
  const moon = moonRaDec(date);
  return [
    { name: 'Sun', ...subsolarPoint(date) }, // the same point that drives the day/night lighting
    { name: 'Moon', ...raDecToSubPoint(moon.ra, moon.dec, date) },
    ...PLANETS.map((name) => {
      const p = planetRaDec(name, date);
      return { name, ...raDecToSubPoint(p.ra, p.dec, date) };
    }),
  ];
}
