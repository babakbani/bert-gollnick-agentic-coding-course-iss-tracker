import { cardLines, type CardInput } from '../identify';
import { placeCard } from '../scene/picking';

/** Hover card for satellites and debris (F017). */
export function createObjectCard(el: HTMLElement) {
  return {
    show(obj: CardInput, pointer: { x: number; y: number }) {
      const [title, ...rest] = cardLines(obj);
      const strong = document.createElement('strong');
      strong.textContent = title ?? '';
      el.replaceChildren(strong, ...rest.map((line) => Object.assign(document.createElement('span'), { textContent: line })));
      el.hidden = false;
      const pos = placeCard(pointer, { width: el.offsetWidth, height: el.offsetHeight }, { width: innerWidth, height: innerHeight });
      el.style.left = `${pos.left}px`;
      el.style.top = `${pos.top}px`;
    },
    hide() {
      el.hidden = true;
    },
  };
}
