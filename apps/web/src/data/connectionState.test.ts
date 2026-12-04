import { describe, it, expect } from 'vitest';
import { INITIAL_STATE, nextState, noticeText } from './connectionState';

const fresh = { type: 'data', stale: false, fetchedAt: '2026-12-04T12:30:46.000Z' } as const;
const stale = { type: 'data', stale: true, fetchedAt: '2026-12-04T12:30:46.000Z' } as const;

describe('connection state', () => {
  it('goes down on an HTTP 503', () => {
    expect(nextState({ kind: 'ok' }, { type: 'error', status: 503 }).kind).toBe('down');
  });
  it('goes down on a network error', () => {
    expect(nextState({ kind: 'ok' }, { type: 'error' }).kind).toBe('down');
  });
  it('recovers to ok on fresh data', () => {
    expect(nextState({ kind: 'down' }, fresh).kind).toBe('ok');
  });
  it('becomes stale, carrying fetchedAt, on stale data', () => {
    expect(nextState({ kind: 'ok' }, stale)).toEqual({ kind: 'stale', since: '2026-12-04T12:30:46.000Z' });
  });
  it('goes from stale back to ok on fresh data', () => {
    expect(nextState({ kind: 'stale', since: 'x' }, fresh).kind).toBe('ok');
  });
  it('starts in a loading state with no notice', () => {
    expect(noticeText(INITIAL_STATE)).toBeNull();
  });
  it('gives the failure message when down and none when ok', () => {
    expect(noticeText({ kind: 'down' })).toBe('Live ISS data is unavailable. Retrying...');
    expect(noticeText({ kind: 'ok' })).toBeNull();
  });
  it('gives the stale message with the local time of the last fix', () => {
    const since = new Date(2026, 11, 4, 13, 30, 46).toISOString();
    expect(noticeText({ kind: 'stale', since })).toBe('Showing the last known position from 13:30:46.');
  });
});
