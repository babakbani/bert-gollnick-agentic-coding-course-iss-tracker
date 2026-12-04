/** 90 minutes of fixes at one every 5 seconds. */
export const TRAIL_CAP = (90 * 60) / 5;

/** Fixed-size buffer: once full, each push drops the oldest point. */
export function createTrail<T>(cap = TRAIL_CAP) {
  let items: T[] = [];
  return {
    push(item: T) {
      items.push(item);
      if (items.length > cap) items = items.slice(items.length - cap);
    },
    points: (): readonly T[] => items,
    clear() {
      items = [];
    },
  };
}
