// Atmosphere maths (F046), shared by the tests and the shaders in scene/atmosphere.ts.
// Pure: no three.js imports.

/** Shell radius in Earth radii: a thin layer, well below the lowest drawn orbit (F021). */
export const ATMOSPHERE_RADIUS = 1.025;

/** Sun height (degrees) at and above which a point is in full daylight. */
export const TWILIGHT_DAY_DEG = 6;
/** Sun height (degrees) at and below which a point is in full night. */
export const TWILIGHT_NIGHT_DEG = -12;

export const SIN_TWILIGHT_DAY = Math.sin((TWILIGHT_DAY_DEG * Math.PI) / 180);
export const SIN_TWILIGHT_NIGHT = Math.sin((TWILIGHT_NIGHT_DEG * Math.PI) / 180);

/** Sharpness of the rim haze: higher keeps it closer to the edge. */
export const RIM_POWER = 4;

/** GLSL's smoothstep: 0 below `a`, 1 above `b`, a smooth S-curve in between. */
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * How much daylight a point gets, from the sine of the Sun's height above its horizon
 * (the dot product of the surface normal and the sun direction): 1 by day, 0 by night,
 * a smooth twilight band in between.
 */
export function dayFactor(sunElevationSin: number): number {
  return smoothstep(SIN_TWILIGHT_NIGHT, SIN_TWILIGHT_DAY, sunElevationSin);
}

/**
 * Strength of the haze at the globe's edge, from the dot product of the surface normal and
 * the direction to the camera: 0 looking straight down, 1 grazing the rim.
 */
export function rimStrength(viewDot: number): number {
  return (1 - Math.min(1, Math.max(0, viewDot))) ** RIM_POWER;
}

/** Strength of the city lights (F046): full at night, fading through twilight, off by day. */
export function cityLightsStrength(sunElevationSin: number): number {
  return 1 - dayFactor(sunElevationSin);
}
