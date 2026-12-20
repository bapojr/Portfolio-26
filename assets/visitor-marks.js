import { stampGraphic, stampSize, stickers } from './stamps.js';
import { svgElement } from './toolbar-icons.js';
import { decorateLayer } from './canvas-selection.js';

// One transaction per complete stroke, erasing gesture, placement or move.
// Keep the original nodes so undo also restores their layer identities.
export function createVisitorMarks(surface, selection, update) {
  const layer = document.createElement('div');
  layer.className = 'visitor-marks';
  surface.append(layer);
  const objects = new Map();
  const history = [],
    future = [];
  let serial = 0;
  let removed = [];

  function notify() {
    update(history.length, future.length);
  }
  function record(undo, redo) {
    history.push({ undo, redo });
    if (history.length > 100) history.shift();
    future.length = 0;
    notify();
  }
  function travel(redo) {
    const entry = (redo ? future : history).pop();
    if (!entry) return;
    if (redo) entry.redo();
    else entry.undo();
    (redo ? history : future).push(entry);
    notify();
  }
  function add(item) {
    const next = [...layer.children].find((node) => Number(node.dataset.order) > item.order);
    layer.insertBefore(item.element, next ?? null);
    objects.set(item.element, item);
    selection.register(item);
  }
  function remove(item) {
    item.element.remove();
    objects.delete(item.element);
    selection.remove(item);
  }
  function register(graphic, title, type, x, y, width, height) {
    const el = document.createElement('div');
    const order = ++serial;
    el.className = 'canvas-layer visitor-object';
    Object.assign(el.dataset, {
      canvasLayer: 'visitor-' + order,
      layerParent: 'home',
      layerLabel: title + ' ' + order,
      layerType: type,
      order,
    });
    Object.assign(el.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
    if (type === 'stroke') el.dataset.ink = graphic.getAttribute('stroke');
    const svg = svgElement('svg', { viewBox: [x, y, width, height].join(' '), 'aria-hidden': true });
    svg.append(graphic);
    el.append(svg);
    const item = { ...decorateLayer(el), order, graphic, x, y };
    add(item);
    record(
      () => remove(item),
      () => add(item),
    );
    surface.dispatchEvent(new CustomEvent('artwork', { detail: type }));
  }

  function startStroke(color, width) {
    const svg = svgElement('svg', { width: '100%', height: '100%', 'aria-hidden': true });
    const path = svgElement('path', {
      fill: 'none',
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'data-mark': 'stroke',
    });
    svg.append(path);
    layer.append(svg);
    return { svg, path, commands: '', width };
  }
  function addPoint(stroke, point) {
    const last = stroke.last;
    stroke.commands += last
      ? `Q${last.x} ${last.y} ${(last.x + point.x) / 2} ${(last.y + point.y) / 2}`
      : `M${point.x} ${point.y}h.01`;
    stroke.last = point;
  }
  function drawStroke(stroke) {
    const p = stroke.last;
    stroke.path.setAttribute('d', stroke.commands + (p ? `L${p.x} ${p.y}` : ''));
  }
  function finishStroke(stroke, cancel) {
    const { svg, path, width } = stroke;
    const box = path.getBBox();
    svg.remove();
    if (!cancel)
      register(
        path,
        'Drawing',
        'stroke',
        box.x - width,
        box.y - width,
        box.width + 2 * width,
        box.height + 2 * width,
      );
  }
  function placeStamp(name, point) {
    const size = name === 'pointer' ? 32 : stampSize;
    const x = point.x - size / 2,
      y = point.y - size / 2;
    const graphic = stampGraphic(name, { x, y, width: size, height: size, 'data-mark': 'stamp' });
    register(
      graphic,
      stickers.find(([, id]) => id === name)?.[0] ?? 'Mouse Cursor',
      'stamp',
      x,
      y,
      size,
      size,
    );
  }
  function eraseAt(point) {
    for (let el = layer.lastElementChild; el; el = el.previousElementSibling) {
      const item = objects.get(el);
      if (!item) continue;
      const x = point.x - item.offset.x,
        y = point.y - item.offset.y;
      if (
        x < item.x - 9 ||
        y < item.y - 9 ||
        x > item.x + el.offsetWidth + 9 ||
        y > item.y + el.offsetHeight + 9
      )
        continue;
      if (item.type === 'stroke') {
        const path = item.graphic;
        const width = path.getAttribute('stroke-width');
        path.setAttribute('stroke-width', Number(width) + 18);
        const hit = path.isPointInStroke(new DOMPoint(x, y));
        path.setAttribute('stroke-width', width);
        if (!hit) continue;
      }
      removed.push(item);
      remove(item);
      return;
    }
  }
  function finishErase() {
    if (!removed.length) return;
    const group = removed;
    removed = [];
    record(
      () => group.forEach(add),
      () => group.forEach(remove),
    );
  }
  function clear(reset = false) {
    removed = [...objects.values()];
    removed.forEach(remove);
    if (!reset) return finishErase();
    removed = [];
    history.length = future.length = serial = 0;
    notify();
  }
  return {
    startStroke,
    addPoint,
    drawStroke,
    breakStroke: (stroke) => {
      stroke.last = null;
    },
    finishStroke,
    placeStamp,
    eraseAt,
    finishErase,
    clear,
    record,
    travel,
  };
}
