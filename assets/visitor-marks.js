import { stampGraphic, stampSize } from './stamps.js';
import { svgElement } from './toolbar-icons.js';

const strokeWidth = 2.25;
const eraserRadius = 9;

function nearSegment(point, start, end, radius) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const progress = lengthSquared
    ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
    : 0;
  return Math.hypot(point.x - start.x - progress * dx, point.y - start.y - progress * dy) <= radius;
}

export function createVisitorMarks(surface) {
  const layer = svgElement('svg', { class: 'visitor-marks', 'aria-hidden': 'true' });
  surface.append(layer);
  const strokes = new Map();
  const stamps = new Map();

  function startStroke(color) {
    const path = svgElement('path', {
      fill: 'none',
      stroke: color,
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'data-mark': 'stroke',
    });
    const stroke = { path, segments: [], commands: '', segment: null };
    strokes.set(path, stroke);
    layer.append(path);
    return stroke;
  }

  function addPoint(stroke, point) {
    if (!stroke.segment) {
      stroke.segment = [point];
      stroke.segments.push(stroke.segment);
      // A tiny first segment renders a round dot for a click without movement.
      stroke.commands += `M${point.x} ${point.y}h.01`;
      return;
    }
    const previous = stroke.segment.at(-1);
    if (point.x === previous.x && point.y === previous.y) return;
    stroke.segment.push(point);
    stroke.commands += `Q${previous.x} ${previous.y} ${(previous.x + point.x) / 2} ${(previous.y + point.y) / 2}`;
  }

  function drawStroke(stroke) {
    const last = stroke.segment?.at(-1);
    // The live endpoint stays under the pointer until the next sample smooths it.
    stroke.path.setAttribute('d', stroke.commands + (last ? `L${last.x} ${last.y}` : ''));
  }

  function breakStroke(stroke) {
    const last = stroke.segment?.at(-1);
    if (last) stroke.commands += `L${last.x} ${last.y}`;
    stroke.segment = null;
  }

  function cancelStroke(stroke) {
    strokes.delete(stroke.path);
    stroke.path.remove();
  }

  function placeStamp(name, point) {
    const size = name === 'pointer' ? 32 : stampSize;
    const graphic = stampGraphic(name, {
      width: size,
      height: size,
      x: point.x - size / 2,
      y: point.y - size / 2,
      'data-mark': 'stamp',
    });
    stamps.set(graphic, { ...point, size });
    layer.append(graphic);
  }

  function eraseAt(point) {
    // Work front to back so a click only removes the topmost mark it hits.
    for (let mark = layer.lastElementChild; mark; mark = mark.previousElementSibling) {
      const stroke = strokes.get(mark);
      if (stroke && stroke.segments.some(segment => segment.some((end, index) =>
        nearSegment(point, segment[Math.max(0, index - 1)], end, eraserRadius + strokeWidth / 2)))) {
        cancelStroke(stroke);
        return;
      }
      const stamp = stamps.get(mark);
      if (stamp && Math.abs(stamp.x - point.x) <= stamp.size / 2 + eraserRadius
        && Math.abs(stamp.y - point.y) <= stamp.size / 2 + eraserRadius) {
        stamps.delete(mark);
        mark.remove();
        return;
      }
    }
  }

  function clear() {
    strokes.clear();
    stamps.clear();
    layer.replaceChildren();
  }

  return { startStroke, addPoint, drawStroke, breakStroke, cancelStroke, placeStamp, eraseAt, clear };
}
