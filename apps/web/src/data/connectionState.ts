import { formatTime } from '../ui/format';

export type ConnectionState =
  | { kind: 'loading' }
  | { kind: 'ok' }
  | { kind: 'stale'; since: string }
  | { kind: 'down' };

export type ConnectionEvent =
  | { type: 'data'; stale: boolean; fetchedAt: string }
  | { type: 'error'; status?: number };

export const INITIAL_STATE: ConnectionState = { kind: 'loading' };

export function nextState(_prev: ConnectionState, event: ConnectionEvent): ConnectionState {
  if (event.type === 'error') return { kind: 'down' };
  return event.stale ? { kind: 'stale', since: event.fetchedAt } : { kind: 'ok' };
}

export function noticeText(state: ConnectionState): string | null {
  switch (state.kind) {
    case 'down':
      return 'Live ISS data is unavailable. Retrying...';
    case 'stale':
      return `Showing the last known position from ${formatTime(new Date(state.since))}.`;
    default:
      return null;
  }
}
