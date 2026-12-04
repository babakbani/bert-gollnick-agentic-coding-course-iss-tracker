import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { vi } from 'vitest';
import { createApp, type AppDeps } from '../src/app.ts';

export const fixture = (name: string): string =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

/** A controllable clock for cache tests. */
export function fakeClock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => { t += ms; } };
}

/** Fake fetch: answers each URL from a table of bodies, or with a status / thrown error. */
export type FakeReply = { body?: string; status?: number; error?: Error; delayMs?: number };
export function fakeFetch(reply: (url: string) => FakeReply) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    const r = reply(url);
    if (r.delayMs) await new Promise((res) => setTimeout(res, r.delayMs));
    if (r.error) throw r.error;
    return new Response(r.body ?? '', { status: r.status ?? 200 });
  });
}

export async function startApp(deps: AppDeps) {
  const server: Server = createApp(deps).listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    // Test-only: bodies are typed loosely so assertions can read fields directly.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    get: (path: string) => fetch(base + path) as Promise<Omit<Response, 'json'> & { json(): Promise<any> }>,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
