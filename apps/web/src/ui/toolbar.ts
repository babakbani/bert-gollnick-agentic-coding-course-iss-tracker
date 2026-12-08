import { LAYER_KEYS, LAYER_LABELS, type LayerKey, type Layers } from '../layers';

const MENU_WIDTH = 220; // px, same as .colour-menu in style.css
const MENU_MARGIN = 12;

export interface ColourOption {
  id: string;
  label: string;
  /** CSS colour tokens shown as dots in front of the label. */
  tokens: string[];
}

function swatches(tokens: string[]) {
  const box = document.createElement('span');
  box.className = 'swatches';
  box.setAttribute('aria-hidden', 'true');
  for (const t of tokens) {
    const dot = document.createElement('span');
    dot.style.background = `var(${t})`;
    box.append(dot);
  }
  return box;
}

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
    /**
     * Insert a menu with coloured dots right after a layer's button (F037). Not a <select>, because
     * some browsers ignore colours in there. It is a popover, so the scrolling phone toolbar cannot
     * cut it off; the radio inputs give arrow keys, and the browser handles Escape and focus.
     * With `keyDelayMs`, stepping through with the arrow keys calls `onChange` only after a pause, or
     * when the menu closes (F038).
     */
    addColourMenu(after: LayerKey, label: string, options: ColourOption[], value: string, onChange: (id: string) => void, keyDelayMs = 0) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `colour-button ${after}`;
      const menu = document.createElement('div');
      menu.className = 'colour-menu';
      menu.popover = 'auto';
      menu.setAttribute('role', 'radiogroup');
      menu.setAttribute('aria-label', label);
      button.popoverTargetElement = menu;
      const renderButton = (o: ColourOption) => {
        button.replaceChildren(swatches(o.tokens), o.label);
        button.setAttribute('aria-label', `${label}: ${o.label}`);
      };
      const close = () => {
        if (menu.matches(':popover-open')) menu.hidePopover();
      };

      let pending: string | null = null; // chosen, but not passed on yet
      let timer: ReturnType<typeof setTimeout> | undefined;
      const apply = () => {
        clearTimeout(timer);
        if (pending === null) return;
        const id = pending;
        pending = null;
        onChange(id);
      };

      for (const o of options) {
        const row = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `${after}-choice`;
        input.className = 'sr-only';
        input.checked = o.id === value;
        input.addEventListener('change', () => {
          renderButton(o);
          pending = o.id;
          clearTimeout(timer);
          if (keyDelayMs > 0) timer = setTimeout(apply, keyDelayMs);
          else apply();
        });
        row.append(input, swatches(o.tokens), o.label);
        row.addEventListener('click', (e) => {
          if (e.detail === 0) return; // arrow keys send clicks with detail 0; only a real click or tap closes
          setTimeout(() => { // after the browser has moved focus to the radio input
            close();
            button.focus();
          });
        });
        menu.append(row);
        if (input.checked) renderButton(o);
      }
      menu.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        close();
      });
      menu.addEventListener('beforetoggle', (e) => {
        if (e.newState !== 'open') return apply();
        const r = button.getBoundingClientRect();
        const left = Math.max(MENU_MARGIN, Math.min(r.left, window.innerWidth - MENU_WIDTH - MENU_MARGIN));
        menu.style.left = `${left}px`;
        menu.style.top = `${r.bottom + 4}px`;
        menu.style.maxHeight = `${window.innerHeight - r.bottom - 4 - MENU_MARGIN}px`;
      });
      menu.addEventListener('toggle', (e) => {
        if (e.newState === 'open') menu.querySelector<HTMLInputElement>('input:checked')?.focus();
      });
      window.addEventListener('resize', close); // it would no longer be under its button
      buttons[after].after(button, menu);
      return {
        setVisible(on: boolean) {
          if (!on) close();
          button.hidden = !on;
        },
      };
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
