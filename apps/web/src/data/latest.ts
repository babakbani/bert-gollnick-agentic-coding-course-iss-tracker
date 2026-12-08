/** Tells whether a finished job is still the last one started, so older results can be dropped (F038). */
export function createLatest() {
  let last = 0;
  return {
    start: (): number => ++last,
    isCurrent: (job: number): boolean => job === last,
  };
}
