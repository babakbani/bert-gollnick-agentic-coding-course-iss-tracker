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
    /** Insert a labelled <select> right after a layer's button; returns it. */
    addPicker(after: LayerKey, label: string, options: { id: string; label: string }[], value: string, onChange: (id: string) => void) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', label);
      for (const o of options) select.append(new Option(o.label, o.id, false, o.id === value));
      select.addEventListener('change', () => onChange(select.value));
      buttons[after].after(select);
      return select;
    },
    /** Show that a layer is still loading (F027). */
    setBusy(key: LayerKey, on: boolean) {
      if (on) buttons[key].setAttribute('aria-busy', 'true');
      else buttons[key].removeAttribute('aria-busy');
    },
    /** Mark a layer's button as failed (message as tooltip), or clear it with null. */
    setError(key: LayerKey, message: string | null) {
      const b = buttons[key];
      if (message) {
        b.dataset.error = 'true';
        b.title = message;
      } else {
        delete b.dataset.error;
        b.removeAttribute('title');
      }
    },
  };
}
