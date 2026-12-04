/**
 * Upstream cache shared by every endpoint:
 * - serves the cached value for `ttlMs`;
 * - after that, refreshes; simultaneous callers share one upstream call;
 * - if the refresh fails, returns the last good value marked stale;
 * - if there is no good value at all, throws UnavailableError.
 */
export interface Cached<T> {
  data: T;
  fetchedAt: number;
  stale: boolean;
}

export class UnavailableError extends Error {}

export interface CacheOptions<T> {
  load: () => Promise<T>;
  ttlMs: number;
  now: () => number;
  /** Called when a refresh fails (for logging). */
  onError?: (err: unknown) => void;
}

export function createCache<T>({ load, ttlMs, now, onError }: CacheOptions<T>) {
  let last: { data: T; fetchedAt: number } | undefined;
  let inFlight: Promise<Cached<T>> | undefined;

  async function refresh(): Promise<Cached<T>> {
    try {
      const data = await load();
      last = { data, fetchedAt: now() };
      return { ...last, stale: false };
    } catch (err) {
      onError?.(err);
      if (last) return { ...last, stale: true };
      throw new UnavailableError(err instanceof Error ? err.message : String(err));
    }
  }

  return {
    get(): Promise<Cached<T>> {
      if (last && now() - last.fetchedAt < ttlMs) return Promise.resolve({ ...last, stale: false });
      inFlight ??= refresh().finally(() => {
        inFlight = undefined;
      });
      return inFlight;
    },
  };
}

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/** Fetch text, failing on non-2xx statuses and after a timeout. */
export async function fetchText(fetchFn: FetchFn, url: string, timeoutMs = 10_000): Promise<string> {
  const res = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`upstream ${url} returned ${res.status}`);
  return res.text();
}
