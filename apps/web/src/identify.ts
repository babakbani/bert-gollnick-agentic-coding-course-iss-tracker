// Turns catalogue codes into readable hover-card text (F017). Pure, no DOM.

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

const STATUSES: Record<string, string> = {
  '+': 'Operational',
  '-': 'Not operational',
  P: 'Partially operational',
  B: 'Backup',
  S: 'Spare',
  X: 'Extended mission',
  D: 'Decayed',
  '': 'Status unknown',
};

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

export interface CardInput {
  name: string;
  type?: string | null;
  owner?: string | null;
  launchDate?: string | null;
  opsStatus?: string | null;
  apogeeKm?: number | null;
  perigeeKm?: number | null;
  inclinationDeg?: number | null;
}

/** Up to four lines of card text; unknown fields are left out. */
export function cardLines(o: CardInput): string[] {
  const join = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');
  const lines = [join([o.name, operatorFor(o.name), o.owner ? countryName(o.owner) : null])];

  const launched = o.launchDate ? formatDate(o.launchDate) : null;
  const second = join([
    o.type ? typeLabel(o.type) : null,
    o.opsStatus != null && o.type !== 'DEB' ? statusLabel(o.opsStatus) : null,
    launched ? `Launched ${launched}` : null,
  ]);
  if (second) lines.push(second);

  const orbit = join([
    o.perigeeKm != null && o.apogeeKm != null ? `Altitude ${Math.round(o.perigeeKm)} to ${Math.round(o.apogeeKm)} km` : null,
    o.inclinationDeg != null ? `Inclination ${o.inclinationDeg.toFixed(1)}°` : null,
  ]);
  if (orbit) lines.push(orbit);

  const origin = debrisOrigin(o.name);
  if (origin) lines.push(origin);
  return lines;
}
