import { describe, it, expect, afterEach } from 'vitest';
import { parseIssResponse } from '../src/iss.ts';
import { fakeClock, fakeFetch, fixture, startApp, type FakeReply } from './helpers.ts';

const ISS_JSON = fixture('wheretheiss.json');

describe('parseIssResponse', () => {
  it('extracts the fields we use from a real wheretheiss.at response', () => {
    expect(parseIssResponse(JSON.parse(ISS_JSON))).toEqual({
      latitude: -0.68865057183764,
      longitude: 96.626317588207,
      altitude: 418.01742960966,
      velocity: 27582.448787559,
      visibility: 'daylight',
      timestamp: 1796387446,
    });
  });

  it('throws when fields are missing', () => {
    expect(() => parseIssResponse({})).toThrow();
  });

  it('throws when a field has the wrong type', () => {
    expect(() => parseIssResponse({ ...JSON.parse(ISS_JSON), latitude: 'north' })).toThrow();
  });
});

describe('GET /api/iss', () => {
  let app: Awaited<ReturnType<typeof startApp>> | undefined;
  afterEach(async () => { await app?.close(); app = undefined; });

  function setup(reply: () => FakeReply) {
    const clock = fakeClock();
    const fetchFn = fakeFetch(() => reply());
    return { clock, fetchFn };
  }

  it('returns fresh data from upstream with stale false and an ISO fetchedAt', async () => {
    const { clock, fetchFn } = setup(() => ({ body: ISS_JSON }));
    app = await startApp({ fetchFn, now: clock.now });
    const res = await app.get('/api/iss');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.latitude).toBe(-0.68865057183764);
    expect(body.stale).toBe(false);
    expect(body.fetchedAt).toBe(new Date(1_000_000).toISOString());
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String(fetchFn.mock.calls[0]![0])).toBe('https://api.wheretheiss.at/v1/satellites/25544');
  });

  it('serves the cache for 4999 ms and refreshes at 5000 ms', async () => {
    const { clock, fetchFn } = setup(() => ({ body: ISS_JSON }));
    app = await startApp({ fetchFn, now: clock.now });
    await app.get('/api/iss');
    clock.advance(4999);
    await app.get('/api/iss');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    clock.advance(1);
    await app.get('/api/iss');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('returns the last good value with stale true when upstream then fails with 500', async () => {
    let fail = false;
    const { clock, fetchFn } = setup(() => (fail ? { status: 500 } : { body: ISS_JSON }));
    app = await startApp({ fetchFn, now: clock.now });
    await app.get('/api/iss');
    fail = true;
    clock.advance(6000);
    const res = await app.get('/api/iss');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.stale).toBe(true);
    expect(body.longitude).toBe(96.626317588207);
    expect(body.fetchedAt).toBe(new Date(1_000_000).toISOString());
  });

  it('treats invalid JSON from upstream as a failure', async () => {
    const { clock, fetchFn } = setup(() => ({ body: '' }));
    app = await startApp({ fetchFn, now: clock.now });
    expect((await app.get('/api/iss')).status).toBe(503);
  });

  it('returns 503 when upstream is down and nothing is cached', async () => {
    const { clock, fetchFn } = setup(() => ({ error: new Error('ECONNREFUSED') }));
    app = await startApp({ fetchFn, now: clock.now });
    const res = await app.get('/api/iss');
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'ISS position unavailable' });
  });

  it('retries once after a network error (wheretheiss.at sometimes fails to connect)', async () => {
    let calls = 0;
    const clock = fakeClock();
    const fetchFn = fakeFetch(() => (++calls === 1 ? { error: new TypeError('fetch failed') } : { body: ISS_JSON }));
    app = await startApp({ fetchFn, now: clock.now });
    const res = await app.get('/api/iss');
    expect(res.status).toBe(200);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('does not retry on an HTTP error status', async () => {
    const clock = fakeClock();
    const fetchFn = fakeFetch(() => ({ status: 500 }));
    app = await startApp({ fetchFn, now: clock.now });
    expect((await app.get('/api/iss')).status).toBe(503);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('shares one upstream call between simultaneous requests', async () => {
    const { clock, fetchFn } = setup(() => ({ body: ISS_JSON, delayMs: 50 }));
    app = await startApp({ fetchFn, now: clock.now });
    const [a, b] = await Promise.all([app.get('/api/iss'), app.get('/api/iss')]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
