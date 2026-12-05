// The app clock (F028): the one source of time for the Sun, Sky, satellites and the ISS, so
// time can run faster than real time. Pure: callers pass the real time in milliseconds.
export interface SimClock {
  readonly realAnchor: number;
  readonly simAnchor: number;
  readonly rate: number;
}

/** Speed steps: real time, 1 minute, 10 minutes and 1 hour per second. */
export const SPEEDS = [1, 60, 600, 3600] as const;
export const SIDEREAL_DAY_S = 86164.0905;
const LIVE_TOLERANCE_MS = 2000;

export const createClock = (realNow: number): SimClock => ({ realAnchor: realNow, simAnchor: realNow, rate: 1 });

export const simTime = (c: SimClock, realNow: number): number => c.simAnchor + (realNow - c.realAnchor) * c.rate;

/** New rate from `realNow` on, re-anchored so the time does not jump. */
export const setRate = (c: SimClock, rate: number, realNow: number): SimClock => ({
  realAnchor: realNow,
  simAnchor: simTime(c, realNow),
  rate,
});

export const backToLive = (realNow: number): SimClock => createClock(realNow);

export const isLive = (c: SimClock, realNow: number): boolean =>
  c.rate === 1 && Math.abs(simTime(c, realNow) - realNow) <= LIVE_TOLERANCE_MS;

/** Camera turn about +Y for `dtSimSeconds` of time: the Earth turns east, so the camera goes west. */
export const spinAngle = (dtSimSeconds: number): number => (-2 * Math.PI * dtSimSeconds) / SIDEREAL_DAY_S;

const pad = (n: number) => String(n).padStart(2, '0');
export const formatSimTime = (d: Date): string =>
  `Simulated ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;
