import { LAYER_KEYS, LAYER_LABELS, type LayerKey, type Layers } from '../layers';

/** Toggle buttons across the top. `onToggle` gets the key; call `render` with the new state. */
export function createToolbar(container: HTMLElement, onToggle: (key: LayerKey) => void) {
  const buttons = {} as Record<LayerKey, HTMLButtonElement>;
  for (const key of LAYER_KEYS) {
    const b = document.createElement('button');
    b.type = 'button';
    const box = document.createElement('span');
    box.className = 'box';
    box.setAttribute('aria-hidden', 'true');
    b.append(box, LAYER_LABELS[key]);
    b.addEventListener('click', () => onToggle(key));
    buttons[key] = b;
    container.append(b);
  }
  return {
    render(layers: Layers) {
      for (const key of LAYER_KEYS) buttons[key].setAttribute('aria-pressed', String(layers[key]));
    },
  };
}
