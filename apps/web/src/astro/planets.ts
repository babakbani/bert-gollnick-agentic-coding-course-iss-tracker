// Planet positions from JPL "Approximate Positions of the Planets" (Standish), Table 1,
// valid 1800 to 2050: Keplerian elements at J2000 and their rates per Julian century.
import { daysSinceJ2000, eclipticToEquatorial } from './subPoint';

export const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'] as const;
export type Planet = (typeof PLANETS)[number];

// [a (au), e, I, L, long. perihelion, long. ascending node] (degrees) and rates per century.
type Elements = [number, number, number, number, number, number];
const ELEMENTS: Record<Planet | 'EMBary', [Elements, Elements]> = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  EMBary: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  Mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  Jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  Uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  Neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};

const R = Math.PI / 180;

/** Heliocentric ecliptic (J2000) position in au. */
function heliocentric(body: Planet | 'EMBary', T: number) {
  const [el, rate] = ELEMENTS[body];
  const [a, e, I, L, varpi, node] = el.map((v, i) => v + rate[i]! * T) as Elements;
  const omega = (varpi - node) * R;
  const M = ((((L - varpi) % 360) + 540) % 360 - 180) * R;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 10; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const [cw, sw, cO, sO, cI, sI] = [Math.cos(omega), Math.sin(omega), Math.cos(node * R), Math.sin(node * R), Math.cos(I * R), Math.sin(I * R)];
  return {
    x: (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    y: (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    z: sw * sI * xp + cw * sI * yp,
  };
}

/** Geocentric RA/Dec (degrees, equinox of date) of a planet. */
export function planetRaDec(planet: Planet, date: Date): { ra: number; dec: number } {
  const T = daysSinceJ2000(date) / 36525;
  const p = heliocentric(planet, T);
  const earth = heliocentric('EMBary', T);
  const x = p.x - earth.x, y = p.y - earth.y, z = p.z - earth.z;
  const lon = Math.atan2(y, x) / R + 1.396971 * T; // precess J2000 ecliptic longitude to the date
  const lat = Math.atan2(z, Math.hypot(x, y)) / R;
  return eclipticToEquatorial(lon, lat, date);
}
