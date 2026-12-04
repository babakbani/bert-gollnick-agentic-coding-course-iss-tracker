import { describe, it, expect, afterEach } from 'vitest';
import { parseAstros } from '../src/astros.ts';
import { fakeClock, fakeFetch, fixture, startApp } from './helpers.ts';

const ASTROS = fixture('astros.json');

describe('parseAstros', () => {
  it('returns the people and the count from a real Open Notify response', () => {
    const parsed = parseAstros(JSON.parse(ASTROS));
    expect(parsed.number).toBe(12);
    expect(parsed.people).toHaveLength(12);
    expect(parsed.people[0]).toEqual({ name: 'Oleg Kononenko', craft: 'ISS' });
  });

  it('throws when people is not a list', () => {
    expect(() => parseAstros({ people: 'x', number: 1 })).toThrow();
  });
});

describe('GET /api/astros', () => {
  let app: Awaited<ReturnType<typeof startApp>> | undefined;
  afterEach(async () => { await app?.close(); app = undefined; });

  it('caches for 1 hour, then serves stale data if upstream fails', async () => {
    const clock = fakeClock();
    let fail = false;
    const fetchFn = fakeFetch(() => (fail ? { error: new Error('down') } : { body: ASTROS }));
    app = await startApp({ fetchFn, now: clock.now });
    expect((await (await app.get('/api/astros')).json()).stale).toBe(false);
    clock.advance(60 * 60 * 1000 - 1);
    await app.get('/api/astros');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    fail = true;
    clock.advance(2);
    const body = await (await app.get('/api/astros')).json();
    expect(body.stale).toBe(true);
    expect(body.number).toBe(12);
    expect(String(fetchFn.mock.calls[0]![0])).toBe('http://api.open-notify.org/astros.json');
  });

  it('returns 503 when upstream is down and nothing is cached', async () => {
    const fetchFn = fakeFetch(() => ({ error: new Error('down') }));
    app = await startApp({ fetchFn, now: fakeClock().now });
    expect((await app.get('/api/astros')).status).toBe(503);
  });
});
