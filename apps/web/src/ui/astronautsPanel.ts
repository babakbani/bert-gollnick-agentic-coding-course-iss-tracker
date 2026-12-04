import { groupByCraft, type Person } from './groupByCraft';

/** Collapsible "People in space" panel (native <details>: keyboard support for free). */
export function createAstronautsPanel(container: HTMLElement) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'People in space';
  const body = document.createElement('div');
  body.textContent = 'Loading...';
  details.append(summary, body);
  container.append(details);

  return {
    update(people: Person[]) {
      summary.textContent = `People in space (${people.length})`;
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
