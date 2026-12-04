import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { startPolling, HttpError } from './issClient';

const READING = {
  latitude: -0.68865057183764, longitude: 96.626317588207, altitude: 418.01742960966,
  velocity: 27582.448787559, visibility: 'daylight', timestamp: 1796387446,
  stale: false, fetchedAt: '2026-12-04T12:30:46.000Z',
};
const ok = (_url: string) => Promise.resolve(new Response(JSON.stringify(READING), { status: 200 }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('startPolling', () => {
  it('fetches at 0 s, 5 s and 10 s', async () => {
    const fetchFn = vi.fn(ok);
    const stop = startPolling({ intervalMs: 5000, fetchFn, onData: () => {}, onError: () => {} });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(fetchFn.mock.calls[0]![0]).toBe('/api/iss');
    stop();
  });

  it('never overlaps: a 7 s fetch delays the next one until it finishes', async () => {
    const fetchFn = vi.fn(() => new Promise<Response>((res) => setTimeout(() => res(new Response(JSON.stringify(READING))), 7000)));
    const stop = startPolling({ intervalMs: 5000, fetchFn, onData: () => {}, onError: () => {} });
    await vi.advanceTimersByTimeAsync(6000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1500);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    stop();
  });

  it('stop() prevents further fetches', async () => {
    const fetchFn = vi.fn(ok);
    const stop = startPolling({ intervalMs: 5000, fetchFn, onData: () => {}, onError: () => {} });
    await vi.advanceTimersByTimeAsync(0);
    stop();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('passes the parsed reading to onData', async () => {
    const onData = vi.fn();
    const stop = startPolling({ intervalMs: 5000, fetchFn: vi.fn(ok), onData, onError: () => {} });
    await vi.advanceTimersByTimeAsync(0);
    expect(onData).toHaveBeenCalledWith(READING);
    stop();
  });

  it('reports an HTTP 503 to onError and keeps polling', async () => {
    const onError = vi.fn();
    const fetchFn = vi.fn(() => Promise.resolve(new Response('{}', { status: 503 })));
    const stop = startPolling({ intervalMs: 5000, fetchFn, onData: () => {}, onError });
    await vi.advanceTimersByTimeAsync(5000);
    expect(onError).toHaveBeenCalledTimes(2);
    expect(onError.mock.calls[0]![0]).toBeInstanceOf(HttpError);
    expect((onError.mock.calls[0]![0] as HttpError).status).toBe(503);
    stop();
  });

  it('reports a network error to onError', async () => {
    const onError = vi.fn();
    const stop = startPolling({ intervalMs: 5000, fetchFn: vi.fn(() => Promise.reject(new TypeError('offline'))), onData: () => {}, onError });
    await vi.advanceTimersByTimeAsync(0);
    expect(onError).toHaveBeenCalledTimes(1);
    stop();
  });
});
