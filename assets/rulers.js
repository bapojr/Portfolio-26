const svgNamespace = 'http://www.w3.org/2000/svg';
const majorStep = 100;

function svgElement(name, attributes) {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, value);
  }
  return node;
}

function createTrack(element, axis) {
  const horizontal = axis === 'x';
  const translate = horizontal ? 'translateX' : 'translateY';
  const dimension = horizontal ? 'width' : 'height';
  const scale = svgElement('svg', { class: 'ruler__scale' });
  const range = document.createElement('span');
  const indicator = document.createElement('span');
  range.className = 'ruler__range';
  indicator.className = 'ruler__pointer';
  range.hidden = indicator.hidden = true;
  element.append(range, scale, indicator);

  function draw(length, zero, minorStep) {
    const depth = horizontal ? element.clientHeight : element.clientWidth;
    scale.setAttribute('width', horizontal ? length : depth);
    scale.setAttribute('height', horizontal ? depth : length);
    const labels = svgElement('g', { class: 'ruler__labels' });
    const ticks = [];
    const firstUnit = Math.ceil(-zero / minorStep) * minorStep;

    for (let unit = firstUnit; unit + zero < length; unit += minorStep) {
      const position = Math.round(unit + zero) + 0.5;
      const major = unit % majorStep === 0;
      const intermediate = unit % (majorStep / 2) === 0;
      const tick = major ? depth - 5 : intermediate ? 8 : 4;
      ticks.push(horizontal
        ? `M${position} ${depth - tick}V${depth}`
        : `M${depth - tick} ${position}H${depth}`);

      if (major) {
        const label = svgElement('text', horizontal
          ? { x: position + 3, y: 9 }
          : { transform: `translate(9 ${position - 3}) rotate(-90)` });
        label.textContent = unit;
        labels.append(label);
      }
    }

    scale.replaceChildren(svgElement('path', { class: 'ruler__ticks', d: ticks.join(' ') }), labels);
  }

  function showRange(start, end, length) {
    const visibleStart = Math.max(0, start);
    const visibleEnd = Math.min(length, end);
    range.hidden = !(visibleEnd > visibleStart);
    if (!range.hidden) {
      range.style.transform = `${translate}(${visibleStart}px)`;
      range.style[dimension] = `${visibleEnd - visibleStart}px`;
    }
  }

  function showPointer(position) {
    indicator.hidden = position === null;
    if (position !== null) indicator.style.transform = `${translate}(${position}px)`;
  }

  return { draw, showRange, showPointer };
}

export function createRulers(canvas, origin, horizontal, vertical) {
  const x = createTrack(horizontal, 'x');
  const y = createTrack(vertical, 'y');
  const compact = window.matchMedia('(max-width: 600px)');
  let rect;
  let zeroX;
  let zeroY;
  let selection = null;
  let pointer = null;

  function drawSelection() {
    if (!selection) {
      x.showRange(0, 0, rect.width);
      y.showRange(0, 0, rect.height);
      return;
    }
    const startX = selection.x + zeroX;
    const startY = selection.y + zeroY;
    x.showRange(startX, startX + selection.width, rect.width);
    y.showRange(startY, startY + selection.height, rect.height);
  }

  function drawPointer() {
    const positionX = pointer ? pointer.x - rect.left : null;
    const positionY = pointer ? pointer.y - rect.top : null;
    const inside = pointer && positionX >= 0 && positionX < rect.width
      && positionY >= 0 && positionY < rect.height;
    x.showPointer(inside ? positionX : null);
    y.showPointer(inside ? positionY : null);
  }

  function refresh() {
    rect = canvas.getBoundingClientRect();
    const zero = origin.getBoundingClientRect();
    zeroX = zero.left - rect.left;
    zeroY = zero.top - rect.top;
    const minorStep = compact.matches ? 25 : 10;
    x.draw(rect.width, zeroX, minorStep);
    y.draw(rect.height, zeroY, minorStep);
    drawSelection();
    realignPointer();
  }

  // Bounds are in canvas units relative to the shared origin. Pass null to clear them.
  function setSelectionBounds(bounds) {
    selection = bounds;
    drawSelection();
  }

  function trackPointer(event) {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    drawPointer();
  }

  function clearPointer(event) {
    if (event.pointerType === 'touch') return;
    pointer = null;
    drawPointer();
  }

  function realignPointer() {
    if (pointer && !canvas.contains(document.elementFromPoint(pointer.x, pointer.y))) {
      pointer = null;
    }
    drawPointer();
  }

  canvas.addEventListener('pointerenter', (event) => {
    rect = canvas.getBoundingClientRect();
    trackPointer(event);
  });
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerleave', clearPointer);
  canvas.addEventListener('pointercancel', clearPointer);
  window.addEventListener('blur', clearPointer);
  window.addEventListener('scroll', (event) => {
    if (event.target === canvas) {
      refresh();
      return;
    }
    rect = canvas.getBoundingClientRect();
    realignPointer();
  }, { capture: true, passive: true });

  refresh();
  return { refresh, setSelectionBounds };
}
