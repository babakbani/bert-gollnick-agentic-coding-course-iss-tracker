import {
  degreesLat,
  degreesLong,
  eciToGeodetic,
  gstime,
  propagate,
  twoline2satrec,
  type SatRec,
} from 'satellite.js';

export interface TleLines {
  line1: string;
  line2: string;
}

export interface GeoPoint {
  lat: number;
  lon: number;
  alt: number; // km
}

function toSatrec(tle: TleLines): SatRec {
  const rec = twoline2satrec(tle.line1, tle.line2);
  if (rec.error !== 0 || !Number.isFinite(rec.no) || rec.no === 0) throw new Error('invalid TLE');
  return rec;
}

function pointAt(rec: SatRec, date: Date): GeoPoint {
  const pv = propagate(rec, date);
  if (!pv || typeof pv.position !== 'object') throw new Error('propagation failed');
  const g = eciToGeodetic(pv.position, gstime(date));
  return { lat: degreesLat(g.latitude), lon: degreesLong(g.longitude), alt: g.height };
}

/** ISS latitude, longitude (degrees) and altitude (km) at `date`, from its TLE (SGP4). */
export function propagateAt(tle: TleLines, date: Date): GeoPoint {
  return pointAt(toSatrec(tle), date);
}

/** Samples from `start` for `minutes`, every `stepSeconds` (both ends included). */
export function predictOrbit(tle: TleLines, start: Date, minutes = 92, stepSeconds = 30): GeoPoint[] {
  const rec = toSatrec(tle);
  const steps = Math.floor((minutes * 60) / stepSeconds);
  const out: GeoPoint[] = [];
  for (let i = 0; i <= steps; i++) out.push(pointAt(rec, new Date(start.getTime() + i * stepSeconds * 1000)));
  return out;
}
