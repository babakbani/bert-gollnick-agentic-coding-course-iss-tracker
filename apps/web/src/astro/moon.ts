// Low-precision lunar position (Astronomical Almanac), error about 0.3 degrees.
import { daysSinceJ2000, eclipticToEquatorial } from './subPoint';

export function moonRaDec(date: Date): { ra: number; dec: number } {
  const T = daysSinceJ2000(date) / 36525;
  const s = (deg: number) => Math.sin((deg * Math.PI) / 180);
  const lon =
    218.32 + 481267.881 * T +
    6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T) +
    0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) -
    0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.5 + 966404.03 * T);
  const lat =
    5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) -
    0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T);
  return eclipticToEquatorial(lon, lat, date);
}
