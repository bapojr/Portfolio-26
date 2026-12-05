const layerSelector = '[data-canvas-layer]';
const handlePositions = [
  [0, 0], [50, 0], [100, 0], [0, 50], [100, 50], [0, 100], [50, 100], [100, 100],
];

function decorateLayer(element) {
  const layerName = element.dataset.layerLabel;
  if (!element.querySelector('.canvas-layer__label')) {
    const label = document.createElement('span');
    label.className = 'canvas-layer__label canvas-layer__layer-name';
    label.textContent = layerName;
    label.setAttribute('aria-hidden', 'true');
    element.append(label);
  }

  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'canvas-layer__control';
  control.setAttribute('aria-label', `Select ${layerName}`);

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
  return { element, control, dimensions };
}

export function createCanvasSelection(canvas, rulers, initialId) {
  const surface = canvas.element.querySelector('.canvas-surface');
  const layers = new Map([...surface.querySelectorAll(layerSelector)]
    .map(element => [element.dataset.canvasLayer, decorateLayer(element)]));
  let tool = 'select';
  let selectedId = layers.has(initialId) ? initialId : null;
  let hoveredId = null;
  let selectedBounds = null;
  let hoveredBounds = null;

  function measure(id) {
    const layer = layers.get(id);
    if (!layer?.element.isConnected || !layer.element.getClientRects().length) return null;
    const origin = canvas.origin.getBoundingClientRect();
    const { x, y, width, height } = layer.element.getBoundingClientRect();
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
      control.setAttribute('aria-pressed', active);
      control.tabIndex = selecting ? 0 : -1;
      dimensions.textContent = active
        ? `${Math.round(selectedBounds.width)} × ${Math.round(selectedBounds.height)}` : '';
    }
    rulers.setSelectionBounds(selectedBounds);
  }

  function setTool(nextTool) {
    if (tool === nextTool) return;
    tool = nextTool;
    hoveredId = null;
    refresh();
  }

  function layerAt(target) {
    const element = target instanceof Element ? target.closest(layerSelector) : null;
    const id = element?.dataset.canvasLayer;
    return layers.get(id)?.element === element && element ? id : null;
  }

  function updateHover(event, target) {
    if (tool !== 'select' || event.pointerType === 'touch') return;
    const nextId = layerAt(target);
    if (nextId === hoveredId) return;
    hoveredId = nextId;
    refresh();
  }

  surface.addEventListener('pointerover', event => updateHover(event, event.target));
  surface.addEventListener('pointerout', event => updateHover(event, event.relatedTarget));
  surface.addEventListener('click', event => {
    if (tool !== 'select') return;
    const control = event.target.closest('a, button, input, select, textarea, [data-canvas-control]');
    if (control && !control.matches('.canvas-layer__control')) return;
    selectedId = layerAt(event.target);
    refresh();
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || tool !== 'select' || !selectedId) return;
    selectedId = null;
    refresh();
  });

  const observer = new ResizeObserver(refresh);
  for (const layer of layers.values()) observer.observe(layer.element, { box: 'border-box' });
  refresh();
  return { refresh, setTool };
}
