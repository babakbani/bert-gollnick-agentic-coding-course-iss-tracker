// Turns catalogue codes into readable hover-card text (F017). Pure, no DOM.
import { debrisSource } from './debrisSources';
import { periodFromTle } from './orbit/simIss';

const OPERATORS: [prefix: string, operator: string][] = [
  ['STARLINK', 'SpaceX'],
  ['ONEWEB', 'OneWeb (Eutelsat)'],
  ['IRIDIUM', 'Iridium'],
  ['GPS', 'US Space Force'],
  ['NAVSTAR', 'US Space Force'],
  ['GALILEO', 'European Union (EUSPA)'],
  ['GLONASS', 'Russia'],
  ['COSMOS', 'Russia'],
  ['BEIDOU', 'China (CNSA)'],
];

const COUNTRIES: Record<string, string> = {
  US: 'United States',
  PRC: 'China',
  CIS: 'Russia (former USSR)',
  UK: 'United Kingdom',
  FR: 'France',
  JPN: 'Japan',
  IND: 'India',
  ESA: 'European Space Agency',
};

const TYPES: Record<string, string> = { PAY: 'Payload', 'R/B': 'Rocket body', DEB: 'Debris', UNK: 'Unknown object' };

// Plain-word statuses (F026).
const STATUSES: Record<string, string> = {
  '+': 'Active',
  '-': 'Inactive (decommissioned or failed)',
  P: 'Partly active',
  B: 'Backup',
  S: 'Spare',
  X: 'Extended mission',
  D: 'Decayed',
  '': 'Status not published',
};

// What a satellite is for, from its name (F026). First match wins.
const PURPOSES: [prefixes: string[], purpose: string][] = [
  [['STARLINK', 'ONEWEB', 'KUIPER'], 'Communications (internet)'],
  [['IRIDIUM', 'GLOBALSTAR', 'ORBCOMM'], 'Communications (phone and data)'],
  [['INTELSAT', 'SES', 'EUTELSAT', 'ASTRA', 'TDRS'], 'Communications (TV, relay)'],
  [['GPS', 'NAVSTAR', 'GALILEO', 'GLONASS', 'BEIDOU'], 'Navigation'],
  [['NOAA', 'GOES', 'METOP', 'METEOR', 'HIMAWARI', 'FENGYUN'], 'Weather'],
  [['LANDSAT', 'SENTINEL', 'WORLDVIEW', 'PLANET', 'FLOCK'], 'Earth observation'],
  [['ISS', 'TIANGONG', 'CSS'], 'Crewed space station'],
  [['HST', 'HUBBLE'], 'Space telescope'],
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function operatorFor(name: string): string | null {
  const upper = name.toUpperCase();
  // Debris keeps the parent's name (e.g. "COSMOS 2251 DEB") but has no operator.
  if (/\bDEB\b/.test(upper)) return null;
  return OPERATORS.find(([prefix]) => upper.startsWith(prefix))?.[1] ?? null;
}

export const countryName = (code: string): string => COUNTRIES[code] ?? code;
export const typeLabel = (code: string): string => TYPES[code] ?? code;
export const statusLabel = (code: string): string => STATUSES[code] ?? `Status ${code}`;

export function purposeFor(name: string, type?: string | null): string | null {
  if (type === 'R/B') return 'Spent rocket stage';
  if (type === 'DEB') return 'Debris';
  const upper = name.toUpperCase();
  return PURPOSES.find(([prefixes]) => prefixes.some((p) => upper.startsWith(p)))?.[1] ?? null;
}

const MU_KM3_S2 = 398600.4418;
const EARTH_RADIUS_KM = 6371;
/** Speed in km/h from the orbital period: vis-viva at the current altitude, else the mean speed. */
export function orbitalSpeedKmh(periodMin: number, nowAltitudeKm?: number | null): number {
  const t = periodMin * 60;
  const a = Math.cbrt(MU_KM3_S2 * (t / (2 * Math.PI)) ** 2);
  const kms = nowAltitudeKm != null
    ? Math.sqrt(MU_KM3_S2 * (2 / (EARTH_RADIUS_KM + nowAltitudeKm) - 1 / a))
    : (2 * Math.PI * a) / t;
  return kms * 3600;
}

export function debrisOrigin(name: string): string | null {
  const upper = name.toUpperCase();
  if (upper.startsWith('FENGYUN 1C DEB')) return "From China's 2007 anti-satellite test";
  if (upper.startsWith('COSMOS 2251 DEB') || upper.startsWith('IRIDIUM 33 DEB')) {
    return 'From the 2009 Iridium 33 and Cosmos 2251 collision';
  }
  if (upper.startsWith('COSMOS 1408 DEB')) return "From Russia's 2021 anti-satellite test";
  return null;
}

function formatDate(iso: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export type RcsBand = 'small' | 'medium' | 'large';

/** Space-Track's usual radar cross section bands: small below 0.1 m², large above 1 m² (F020). */
export function rcsBand(rcsM2: number | null | undefined): RcsBand | null {
  if (rcsM2 == null) return null;
  if (rcsM2 < 0.1) return 'small';
  return rcsM2 <= 1 ? 'medium' : 'large';
}

const WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export function formatRcs(rcsM2: number): string {
  if (rcsM2 < 0.01) return '<0.01 m²';
  return `${rcsM2 < 10 ? rcsM2.toFixed(2) : WHOLE.format(rcsM2)} m²`;
}

export interface CardInput {
  name: string;
  noradId?: number;
  type?: string | null;
  owner?: string | null;
  launchDate?: string | null;
  opsStatus?: string | null;
  apogeeKm?: number | null;
  perigeeKm?: number | null;
  inclinationDeg?: number | null;
  rcsM2?: number | null;
  periodMin?: number | null;
  /** Second line of the object's orbit data (TLE), for its period when the catalogue has none (F036). */
  line2?: string;
  /** Altitude right now, from the drawn position (F021). */
  nowAltitudeKm?: number | null;
}

/** Minutes per orbit: from the catalogue, else from the object's own orbit data (F036). */
export const cardPeriodMin = (o: CardInput): number | null => o.periodMin ?? (o.line2 ? periodFromTle(o.line2) : null);

/** One fact per line (F026, F036): name, who, what for, status and launch, altitude, speed, orbit details, origin. */
export function cardLines(o: CardInput): string[] {
  const join = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');
  const isObject = o.type === 'R/B' || o.type === 'DEB'; // never "active": no status words
  const period = cardPeriodMin(o);
  const launched = o.launchDate ? formatDate(o.launchDate) : null;
  const what = purposeFor(o.name, o.type) ?? (o.type && o.type !== 'PAY' ? typeLabel(o.type) : null);
  const lines = [
    o.name,
    join([operatorFor(o.name), o.owner ? countryName(o.owner) : null]),
    what,
    join([o.opsStatus != null && !isObject ? statusLabel(o.opsStatus) : null, launched ? `Launched ${launched}` : null]),
    join([
      o.perigeeKm != null && o.apogeeKm != null ? `Altitude ${Math.round(o.perigeeKm)} to ${Math.round(o.apogeeKm)} km` : null,
      o.nowAltitudeKm != null ? `Now ${WHOLE.format(o.nowAltitudeKm)} km` : null,
    ]),
    period != null ? `Speed ${WHOLE.format(Math.round(orbitalSpeedKmh(period, o.nowAltitudeKm) / 100) * 100)} km/h` : null,
    join([
      o.periodMin != null ? `Orbits every ${o.periodMin.toFixed(1)} min` : null,
      o.inclinationDeg != null ? `Inclination ${o.inclinationDeg.toFixed(1)}°` : null,
      o.rcsM2 != null ? `Radar size ${formatRcs(o.rcsM2)} (${rcsBand(o.rcsM2)})` : null,
    ]),
    debrisOrigin(o.name),
  ];
  return lines.filter((l): l is string => !!l);
}

// ---- picture on the hover card (F030) ----
export type CardIcon = 'satellite' | 'dead' | 'rocket' | 'wreck' | 'panel' | 'plate' | 'foil' | 'rock';
export const CARD_ICONS: Record<CardIcon, { src: string; alt: string }> = {
  satellite: { src: '/icons/card-satellite.png', alt: 'Satellite' },
  dead: { src: '/icons/card-dead.png', alt: 'Dead satellite' },
  rocket: { src: '/icons/card-rocket.png', alt: 'Rocket stage' },
  wreck: { src: '/icons/card-wreck.png', alt: 'Debris' },
  panel: { src: '/icons/card-panel.png', alt: 'Debris' },
  plate: { src: '/icons/card-plate.png', alt: 'Debris' },
  foil: { src: '/icons/card-foil.png', alt: 'Debris' },
  rock: { src: '/icons/card-rock.png', alt: 'Unknown object' },
};

// Small debris: the catalogue does not say which part it was, so these are only for variety (F039).
const SMALL_PIECES = ['panel', 'plate', 'foil'] as const;

/** Which picture the card shows (F030, F039). An object always gets the same one. */
export function cardIcon(o: CardInput): CardIcon | null {
  if (!o.type) return null;
  if (o.type === 'R/B') return 'rocket';
  if (o.type === 'PAY') {
    const dead = o.opsStatus === '-' || o.opsStatus === 'D' || debrisSource(o.name) !== null;
    return dead ? 'dead' : 'satellite';
  }
  if (o.type !== 'DEB') return 'rock';
  const band = rcsBand(o.rcsM2);
  if (band === 'medium' || band === 'large') return 'wreck';
  return SMALL_PIECES[(o.noradId ?? 1) % 3] ?? 'plate';
}
