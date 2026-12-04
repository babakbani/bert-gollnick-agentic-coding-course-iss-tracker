import { describe, it, expect, afterEach } from 'vitest';
import { parseTle } from '../src/tle.ts';
import { fakeClock, fakeFetch, fixture, startApp } from './helpers.ts';

const TLE = fixture('iss.tle');

describe('parseTle', () => {
  it('parses the name and the two element lines', () => {
    const tle = parseTle(TLE);
    expect(tle.name).toBe('ISS (ZARYA)');
    expect(tle.line1.startsWith('1 25544U')).toBe(true);
    expect(tle.line2.startsWith('2 25544')).toBe(true);
  });

  it('throws on text that is not a TLE', () => {
    expect(() => parseTle('garbage')).toThrow();
  });
});

describe('GET /api/iss/tle', () => {
  let app: Awaited<ReturnType<typeof startApp>> | undefined;
  afterEach(async () => { await app?.close(); app = undefined; });

  it('returns the TLE and caches it for 2 hours', async () => {
    const clock = fakeClock();
    const fetchFn = fakeFetch(() => ({ body: TLE }));
    app = await startApp({ fetchFn, now: clock.now });
    const body = await (await app.get('/api/iss/tle')).json();
    expect(body.name).toBe('ISS (ZARYA)');
    expect(body.stale).toBe(false);
    expect(String(fetchFn.mock.calls[0]![0])).toBe(
      'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle',
    );
    clock.advance(2 * 60 * 60 * 1000 - 1);
    await app.get('/api/iss/tle');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('returns 503 when CelesTrak is down and nothing is cached', async () => {
    const fetchFn = fakeFetch(() => ({ status: 503 }));
    app = await startApp({ fetchFn, now: fakeClock().now });
    expect((await app.get('/api/iss/tle')).status).toBe(503);
  });
});
