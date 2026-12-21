import { stampCursor, sticker, stickers } from './stamps.js';
import { toolbarIcon } from './toolbar-icons.js';
import { createVisitorMarks } from './visitor-marks.js';

const tools = [
  ['select', 'Select'],
  ['hand', 'Hand'],
  ['marker', 'Marker'],
  ['stamp', 'Stamp'],
  ['eraser', 'Eraser'],
  ['undo', 'Undo'],
  ['redo', 'Redo'],
  ['clear', 'Clear artwork'],
  ['reset', 'Reset canvas'],
];
const colors = [
  ['Black', '#161616'],
  ['Red-orange', '#F23E1B'],
  ['Yellow', '#FFBD00'],
  ['Green', '#119B4A'],
  ['Blue', '#1795ED'],
  ['Violet', '#8A39FA'],
];
const stamps = [['Mouse Cursor', 'pointer'], ...stickers];
const controlSelector = 'a, button, input, select, textarea, [contenteditable], [data-canvas-control]';

function labeledButton(className, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  return button;
}

function createPalette(id, kind, label, options, renderChoice, choose) {
  const tray = document.createElement('div');
  tray.id = id;
  tray.className = `tool-palette tool-palette--${kind}`;
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', label);
  const buttons = options.map(([name, value], index) => {
    const button = labeledButton(`palette-choice ${kind === 'colors' ? 'swatch' : 'stamp'}-choice`, name);
    button.setAttribute('aria-pressed', index === 0);
    renderChoice(button, value);
    button.addEventListener('click', () => {
      choose(value);
      buttons.forEach(option => option.setAttribute('aria-pressed', option === button));
    });
    tray.append(button);
    return button;
  });
  return tray;
}

export function createToolbar(container, canvas, selection) {
  const surface = canvas.querySelector('.canvas-surface');
  const marks = createVisitorMarks(surface, selection, (undo, redo) => {
    buttons.get('undo').disabled = !undo;
    buttons.get('redo').disabled = !redo;
  });
  let width = 2.25;
  let tool = 'select';
  let color = colors[0][1];
  let stamp = stamps[0][1];
  let interaction = null;

  const markerPalette = createPalette('marker-colors', 'colors', 'Marker colors', colors,
    (button, value) => button.style.setProperty('--swatch', value),
    value => { color = value; });
  const widths = [2.25,5,9].map(size => {
    const b = labeledButton('palette-choice stroke-choice', 'Stroke width ' + size + ' px');
    b.style.setProperty('--weight', size + 'px');
    b.setAttribute('aria-pressed', size === width);
    b.onclick = () => {
      width = size;
      widths.forEach(option => option.setAttribute('aria-pressed', option === b));
    };
    return b;
  });
  markerPalette.append(...widths);
  const stampPalette = createPalette('stamp-choices', 'stamps', 'Stamp choices', stamps,
    (button, value) => button.append(value === 'pointer' ? toolbarIcon(value) : sticker(value).cloneNode()),
    value => {
      stamp = value;
      updateStampCursor();
    });
  const palettes = { marker: markerPalette, stamp: stampPalette };
  const bar = document.createElement('div');
  bar.className = 'toolbar-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Canvas tools');

  const buttons = new Map();
  for (const [id, label] of tools) {
    if (id === 'marker' || id === 'stamp') {
      const divider = document.createElement('span');
      divider.className = 'tool-divider';
      divider.setAttribute('aria-hidden', 'true');
      bar.append(divider);
    }
    const button = labeledButton('tool-button', label);
    button.dataset.tool = id;
    const tooltip = document.createElement('span');
    tooltip.className = 'tool-tooltip';
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.textContent = label;
    button.append(toolbarIcon(id), tooltip);
    if (palettes[id]) button.setAttribute('aria-controls', palettes[id].id);
    button.addEventListener('click', () => {
      if (id === 'reset') {
        setTool('select');
        surface.dispatchEvent(new Event('reset-canvas'));
        marks.clear(true);
      } else if (id === 'undo' || id === 'redo') {
        endInteraction(true);
        marks.travel(id === 'redo');
      } else if (id === 'clear') {
        endInteraction(true);
        marks.clear();
      } else {
        setTool(id);
      }
    });
    button.disabled = id === 'undo' || id === 'redo';
    buttons.set(id, button);
    bar.append(button);
  }

  container.append(bar, markerPalette, stampPalette);
  setTool('select');

  function updateStampCursor() {
    canvas.style.setProperty('--stamp-cursor', stampCursor(stamp));
  }

  // A stamp selected before its PNG has decoded starts with the fallback cursor.
  for (const [, id] of stickers) {
    const image = sticker(id);
    if (!image.complete) image.addEventListener('load', () => {
      if (tool === 'stamp' && stamp === id) updateStampCursor();
    }, { once: true });
  }

  function setTool(nextTool) {
    endInteraction(true);
    tool = nextTool;
    canvas.dataset.canvasTool = tool;
    if (tool === 'stamp') updateStampCursor();
    for (const [id, button] of buttons) {
      if (['select', 'hand', 'marker', 'stamp', 'eraser'].includes(id)) button.setAttribute('aria-pressed', id === tool);
      if (palettes[id]) {
        const open = id === tool;
        button.setAttribute('aria-expanded', open);
        palettes[id].toggleAttribute('data-open', open);
        palettes[id].inert = !open;
      }
    }
    selection.setTool(tool);
  }

  function isCanvasPoint(x, y) {
    const target = document.elementFromPoint(x, y);
    return target && surface.contains(target) && !target.closest(controlSelector);
  }

  function toPoint(sample, rect) {
    return { x: sample.clientX - rect.left, y: sample.clientY - rect.top };
  }

  function startInteraction(event) {
    if (tool === 'select' || interaction || event.button !== 0 || !event.isPrimary
      || !isCanvasPoint(event.clientX, event.clientY)) return;

    event.preventDefault();
    const start = toPoint(event, surface.getBoundingClientRect());
    interaction = { pointerId: event.pointerId, start, previous: start, clientY: event.clientY, scrollTop: canvas.scrollTop };
    canvas.setPointerCapture(event.pointerId);

    if (tool === 'hand') {
      canvas.setAttribute('data-grabbing', '');
    } else if (tool === 'marker') {
      interaction.stroke = marks.startStroke(color, width);
      marks.addPoint(interaction.stroke, start);
      marks.drawStroke(interaction.stroke);
    } else if (tool === 'eraser') {
      marks.eraseAt(start);
    }
  }

  function moveInteraction(event) {
    if (interaction?.pointerId !== event.pointerId) return;
    if (tool === 'hand') {
      canvas.scrollTo({ top: interaction.scrollTop + interaction.clientY - event.clientY, behavior: 'instant' });
      return;
    }
    if (tool === 'stamp') return;

    const rect = surface.getBoundingClientRect();
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [event]) {
      if (!isCanvasPoint(sample.clientX, sample.clientY)) {
        if (interaction.stroke) marks.breakStroke(interaction.stroke);
        interaction.previous = null;
        continue;
      }
      const point = toPoint(sample, rect);
      if (interaction.stroke) marks.addPoint(interaction.stroke, point);
      else eraseBetween(interaction.previous, point, rect);
      interaction.previous = point;
    }
    if (interaction.stroke) marks.drawStroke(interaction.stroke);
  }

  function eraseBetween(previous, point, rect) {
    if (!previous) {
      marks.eraseAt(point);
      return;
    }
    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const steps = Math.ceil(Math.hypot(dx, dy) / 7);
    for (let step = 1; step <= steps; step++) {
      const x = previous.x + dx * step / steps;
      const y = previous.y + dy * step / steps;
      if (isCanvasPoint(x + rect.left, y + rect.top)) marks.eraseAt({ x, y });
    }
  }

  function finishInteraction(event) {
    if (interaction?.pointerId !== event.pointerId) return;
    if (tool === 'stamp' && isCanvasPoint(event.clientX, event.clientY)) {
      const point = toPoint(event, surface.getBoundingClientRect());
      if (Math.hypot(point.x - interaction.start.x, point.y - interaction.start.y) <= 8) {
        marks.placeStamp(stamp, point);
      }
    } else {
      moveInteraction(event);
    }
    endInteraction();
  }

  function endInteraction(cancel = false) {
    if (!interaction) return;
    const { pointerId, stroke } = interaction;
    interaction = null;
    if (stroke) marks.finishStroke(stroke, cancel);
    if (tool === 'eraser') marks.finishErase();
    canvas.removeAttribute('data-grabbing');
    if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
  }

  function cancelInteraction(event) {
    if (interaction?.pointerId === event.pointerId) endInteraction(true);
  }

  canvas.addEventListener('pointerdown', startInteraction);
  canvas.addEventListener('pointermove', moveInteraction);
  canvas.addEventListener('pointerup', finishInteraction);
  canvas.addEventListener('pointercancel', cancelInteraction);
  canvas.addEventListener('lostpointercapture', cancelInteraction);

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || tool === 'select') return;
    const restoreFocus = container.contains(document.activeElement);
    event.preventDefault();
    setTool('select');
    if (restoreFocus) buttons.get('select').focus();
  });

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || interaction || surface.querySelector('[data-dragging]') || !(event.ctrlKey || event.metaKey)
      || event.target.closest('input,textarea,[contenteditable]')
      || canvas.getBoundingClientRect().bottom < innerHeight * .5) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    marks.travel(key === 'y' || event.shiftKey);
  });
  return { select: () => setTool('select'), record: marks.record };
}
