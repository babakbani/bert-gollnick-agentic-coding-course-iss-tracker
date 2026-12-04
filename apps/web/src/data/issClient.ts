export interface IssReading {
  latitude: number;
  longitude: number;
  altitude: number; // km
  velocity: number; // km/h
  visibility: string; // "daylight" | "eclipsed"
  timestamp: number; // Unix seconds
  stale: boolean;
  fetchedAt: string; // ISO 8601
}

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

export type FetchFn = (url: string) => Promise<Response>;

export async function fetchJson<T>(url: string, fetchFn: FetchFn): Promise<T> {
  const res = await fetchFn(url);
  if (!res.ok) throw new HttpError(res.status);
  return (await res.json()) as T;
}

export interface PollOptions<T> {
  intervalMs: number;
  fetchFn: FetchFn;
  url?: string;
  onData: (data: T) => void;
  onError: (err: unknown) => void;
}

/**
 * Fetch `url` now and then every `intervalMs`. A new request starts only after the
 * previous one finished, so requests never overlap. Returns a stop function.
 */
export function startPolling<T = IssReading>({
  intervalMs,
  fetchFn,
  url = '/api/iss',
  onData,
  onError,
}: PollOptions<T>): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tick = async () => {
    const started = Date.now();
    try {
      const data = await fetchJson<T>(url, fetchFn);
      if (!stopped) onData(data);
    } catch (err) {
      if (!stopped) onError(err);
    }
    if (stopped) return;
    const wait = Math.max(0, intervalMs - (Date.now() - started));
    timer = setTimeout(tick, wait);
  };

  void tick();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}
