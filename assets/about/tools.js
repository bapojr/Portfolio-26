import { toolbarIcon } from '../toolbar-icons.js';
import { sticker, stickers } from '../stamps.js';

const shapes = ['line', 'rectangle', 'circle'];
const colors = { Black: '#171817', Blue: '#305aff', Pink: '#e9377c', Orange: '#f7a126' };

export function createTools(root, choose) {
  const bar = document.createElement('div');
  bar.className = 'toolbar-bar';
  root.append(bar);
  const buttons = {};
  const trays = {};
  let opened;
  function button(parent, label, icon, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', label);
    el.className = 'tool-button';
    el.innerHTML = '<span class="tool-tooltip" aria-hidden="true"></span>';
    el.lastChild.textContent = label;
    el.prepend(icon);
    el.onclick = action;
    parent.append(el);
    return el;
  }
  function close() {
    if (!opened) return;
    trays[opened].removeAttribute('data-open');
    buttons[opened].setAttribute('aria-expanded', 'false');
    opened = null;
  }
  function control(id, label, icon = toolbarIcon(id)) {
    const b = button(bar, label, icon, () => {
      const toggle = opened !== id;
      close();
      if (!trays[id]) return choose(id);
      if (!toggle) return;
      opened = id;
      b.setAttribute('aria-expanded', 'true');
      trays[id].toggleAttribute('data-open', true);
      if (b.matches(':focus-visible')) trays[id].querySelector('button').focus({ preventScroll: true });
    });
    b.dataset.act = id;
    buttons[id] = b;
    return b;
  }
  function tray(id, label, icon, options) {
    const b = control(id, label, icon);
    const panel = document.createElement('div');
    panel.className = 'tool-palette tool-palette--stamps';
    panel.id = 'about-' + id;
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', label);
    b.setAttribute('aria-controls', panel.id);
    b.setAttribute('aria-expanded', 'false');
    for (const [name, graphic, key, value] of options) {
      const item = button(panel, name, graphic, () => {
        close();
        b.focus({ preventScroll: true });
        choose(key, value);
      });
      item.dataset[key] = value;
      item.className = 'palette-choice stamp-choice';
    }
    trays[id] = panel;
    root.append(panel);
  }
  function dot(color, size) {
    const swatch = document.createElement('b');
    Object.assign(swatch.style, {
      width: size + 'px',
      height: size + 'px',
      borderRadius: '50%',
      background: color,
    });
    return swatch;
  }
  const divide = () => bar.insertAdjacentHTML('beforeend', '<span class="tool-divider"></span>');
  control('select', 'Select / Move').dataset.tool = 'select';
  control('pen', 'Pen', toolbarIcon('marker'));
  control('erase', 'Eraser', toolbarIcon('eraser'));
  const sample = dot(colors.Blue, 14);
  tray('style', 'Colour and stroke width', sample, [
    ...Object.entries(colors).map(([label, c]) => [label, dot(c, 18), 'color', c]),
    ...[2, 4, 8, 13].map((n) => [n + ' px', dot('currentColor', n), 'width', String(n)]),
  ]);
  divide();
  tray(
    'shapes',
    'Shapes',
    toolbarIcon('rectangle'),
    shapes.map((k) => [k[0].toUpperCase() + k.slice(1), toolbarIcon(k), 'shape', k]),
  );
  tray(
    'stamps',
    'Stamps',
    toolbarIcon('stamp'),
    stickers.map(([name, id]) => [name, sticker(id).cloneNode(), 'stamp', id]),
  );
  divide();
  control('undo', 'Undo');
  control('redo', 'Redo');
  control('clear', 'Clear doodles');

  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget)) close();
  });
  root.closest('#about').addEventListener('pointerdown', (e) => {
    if (!root.contains(e.target)) close();
  });
  function update(tool, color, width, stamp, canUndo, canRedo, canClear) {
    const shape = shapes.includes(tool);
    const active = shape ? 'shapes' : tool;
    for (const key of ['select', 'pen', 'erase', 'shapes', 'stamps'])
      buttons[key].setAttribute('aria-pressed', key === active);
    if (shape && buttons.shapes.dataset.shape !== tool) {
      buttons.shapes.dataset.shape = tool;
      buttons.shapes.firstChild.replaceWith(toolbarIcon(tool));
    }
    sample.style.background = color;
    const values = { color, width: String(width), shape: tool, stamp };
    for (const item of root.querySelectorAll('.palette-choice')) {
      const key = Object.keys(item.dataset)[0];
      item.setAttribute('aria-pressed', item.dataset[key] === values[key]);
    }
    buttons.undo.disabled = !canUndo;
    buttons.redo.disabled = !canRedo;
    buttons.clear.disabled = !canClear;
  }
  return { close, update };
}
