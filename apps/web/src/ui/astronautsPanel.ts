import { groupByCraft, type Person } from './groupByCraft';

/** Collapsible "People in space" panel (native <details>: keyboard support for free). */
export function createAstronautsPanel(container: HTMLElement) {
  const details = document.createElement('details');
  details.className = 'glass';
  const summary = document.createElement('summary');
  const count = document.createElement('span');
  count.className = 'sr-only';
  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.setAttribute('aria-hidden', 'true');
  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.innerHTML =
    '<svg class="chevron" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>';
  meta.prepend(badge);
  summary.append('People in space', count, meta); // screen readers hear "People in space (N)"
  const body = document.createElement('div');
  body.className = 'crew';
  body.textContent = 'Loading...';
  details.append(summary, body);
  container.append(details);

  return {
    update(people: Person[]) {
      count.textContent = ` (${people.length})`;
      badge.textContent = String(people.length);
      body.replaceChildren();
      for (const g of groupByCraft(people)) {
        const h = document.createElement('h3');
        h.textContent = g.craft;
        const ul = document.createElement('ul');
        for (const name of g.names) {
          const li = document.createElement('li');
          li.textContent = name;
          ul.append(li);
        }
        body.append(h, ul);
      }
      const note = document.createElement('p');
      note.className = 'note';
      note.textContent = 'Source: Open Notify. It may lag behind real crew changes.';
      body.append(note);
    },
    showError() {
      body.textContent = 'Crew list unavailable';
    },
  };
}
