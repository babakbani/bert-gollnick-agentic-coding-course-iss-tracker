import { CARD_ICONS, cardIcon, cardLines, type CardInput } from '../identify';
import { placeCard } from '../scene/picking';

/** Hover card for satellites and debris (F017). */
export function createObjectCard(el: HTMLElement) {
  return {
    show(obj: CardInput, pointer: { x: number; y: number }) {
      const [title, ...rest] = cardLines(obj);
      const strong = document.createElement('strong');
      strong.textContent = title ?? '';
      const lines = rest.map((line) => Object.assign(document.createElement('span'), { textContent: line }));
      const kind = cardIcon(obj.type);
      if (kind) {
        // Fixed size, so the card is measured correctly before the picture loads (F030).
        const img = Object.assign(document.createElement('img'), { ...CARD_ICONS[kind], width: 64, height: 64, className: `card-icon ${kind}` });
        el.replaceChildren(img, strong, ...lines);
      } else {
        el.replaceChildren(strong, ...lines);
      }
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
