import { noticeText, type ConnectionState } from '../data/connectionState';

/** Banner that shows when live data is down or stale, and hides on recovery. */
export function renderNotice(el: HTMLElement, state: ConnectionState): void {
  const text = noticeText(state);
  el.hidden = text === null;
  el.textContent = text ?? '';
  el.dataset.kind = state.kind;
}
