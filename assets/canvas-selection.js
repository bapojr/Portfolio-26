const layerSelector = '[data-canvas-layer]';
const handlePositions = [
  [0, 0], [50, 0], [100, 0], [0, 50], [100, 50], [0, 100], [50, 100], [100, 100],
];

export function decorateLayer(element) {
  const { canvasLayer: id, layerLabel: label, layerType: type, layerParent: parent } = element.dataset;
  if (!element.querySelector('.canvas-layer__label')) {
    const labelElement = document.createElement('span');
    labelElement.className = 'canvas-layer__label canvas-layer__layer-name';
    labelElement.textContent = label;
    labelElement.setAttribute('aria-hidden', 'true');
    element.append(labelElement);
  }

  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'canvas-layer__control';
  control.setAttribute('aria-label', `Select ${label}`);

  const overlay = document.createElement('div');
  overlay.className = 'canvas-layer__overlay';
  overlay.setAttribute('aria-hidden', 'true');
  for (const [x, y] of handlePositions) {
    const handle = document.createElement('i');
    handle.className = 'canvas-layer__handle';
    handle.style.setProperty('--handle-x', x + '%');
    handle.style.setProperty('--handle-y', y + '%');
    overlay.append(handle);
  }

  const dimensions = document.createElement('span');
  dimensions.className = 'canvas-layer__dimensions';
  overlay.append(dimensions);
  element.append(control, overlay);
  return { id, label, type, parent, element, offset: { x: 0, y: 0 }, text: element.querySelector('[data-layer-text]'), control, dimensions, overlay };
}

export function createCanvasSelection(canvas, rulers, initialId) {
  const surface = canvas.element.querySelector('.canvas-surface');
  const layers = new Map([...surface.querySelectorAll(layerSelector)]
    .map(element => [element.dataset.canvasLayer, decorateLayer(element)]));
  const listeners = new Set();
  let tool = 'select';
  let selectedId = layers.has(initialId) ? initialId : null;
  let hoveredId = null;
  let hoverSource = null;
  let selectionSource = selectedId ? 'authored' : null;
  let selectionRevision = 0;
  let selectedBounds = null;
  let hoveredBounds = null;

  function measure(id) {
    const layer = layers.get(id);
    if (!layer?.element.isConnected || !layer.element.getClientRects().length) return null;
    const origin = canvas.origin.getBoundingClientRect();
    const { x, y, width, height } = layer.overlay.getBoundingClientRect();
    return { x: x - origin.x, y: y - origin.y, width, height };
  }

  function refresh() {
    const selecting = tool === 'select';
    selectedBounds = selecting ? measure(selectedId) : null;
    hoveredBounds = selecting ? measure(hoveredId) : null;
    for (const [id, { element, control, dimensions }] of layers) {
      const active = id === selectedId && Boolean(selectedBounds);
      element.toggleAttribute('data-selected', active);
      element.toggleAttribute('data-hovered', !active && id === hoveredId && Boolean(hoveredBounds));
      if (control.getAttribute('aria-pressed') !== String(active)) control.setAttribute('aria-pressed', active);
      const tabIndex = selecting ? 0 : -1;
      if (control.tabIndex !== tabIndex) control.tabIndex = tabIndex;
      const size = active
        ? `${Math.round(selectedBounds.width)} × ${Math.round(selectedBounds.height)}` : '';
      if (dimensions.textContent !== size) dimensions.textContent = size;
    }
    rulers.setSelectionBounds(selectedBounds);
    const state = {
      tool,
      selectionSource,
      selectionRevision,
      selected: selectedBounds ? { ...layers.get(selectedId), bounds: selectedBounds } : null,
      hovered: hoveredBounds ? { ...layers.get(hoveredId), bounds: hoveredBounds } : null,
    };
    for (const listener of listeners) listener(state);
  }

  function setTool(nextTool) {
    if (tool === nextTool) return;
    tool = nextTool;
    hoveredId = null;
    hoverSource = null;
    refresh();
  }

  function layerAt(target) {
    const element = target instanceof Element ? target.closest(layerSelector) : null;
    const id = element?.dataset.canvasLayer;
    return layers.get(id)?.element === element && element ? id : null;
  }

  function hover(id, source) {
    if (tool !== 'select' || (!id && hoverSource !== source)) return;
    if (id === hoveredId && source === hoverSource) return;
    hoveredId = layers.has(id) ? id : null;
    hoverSource = hoveredId ? source : null;
    refresh();
  }

  function select(id, source) {
    if (tool !== 'select') return;
    selectedId = layers.has(id) ? id : null;
    selectionSource = selectedId ? source : null;
    selectionRevision++;
    refresh();
  }

  function updateCanvasHover(event, target) {
    if (event.pointerType !== 'touch') hover(layerAt(target), 'canvas');
  }

  surface.addEventListener('pointerover', event => updateCanvasHover(event, event.target));
  surface.addEventListener('pointerout', event => updateCanvasHover(event, event.relatedTarget));
  surface.addEventListener('click', event => {
    if (tool !== 'select' || event.target.closest('[data-editing]')) return;
    const control = event.target.closest('a, button, input, select, textarea, [data-canvas-control]');
    if (control && !control.matches('.canvas-layer__control')) return;
    select(layerAt(event.target), 'canvas');
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || tool !== 'select' || !selectedId) return;
    select(null);
  });

  const observer = new ResizeObserver(refresh);
  for (const layer of layers.values()) observer.observe(layer.overlay, { box: 'border-box' });
  refresh();
  function subscribe(listener) {
    listeners.add(listener);
    refresh();
    return () => listeners.delete(listener);
  }

  function register(layer) {
    layers.set(layer.id, layer);
    observer.observe(layer.overlay, { box: 'border-box' });
    refresh();
  }
  function remove(layer) {
    layers.delete(layer.id);
    observer.unobserve(layer.overlay);
    if (layer.id === hoveredId) hoveredId = null;
    if (layer.id === selectedId) {
      selectedId = selectionSource = null;
      selectionRevision++;
    }
    refresh();
  }
  return {
    refresh, setTool, select, hover, subscribe, register, remove,
    get tool() { return tool; },
    get source() { return selectionSource; },
    get selected() { return layers.get(selectedId); },
    get layers() { return [...layers.values()]; },
    at(target) { return layers.get(layerAt(target)); },
  };
}
