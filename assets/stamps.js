import { svgElement, toolbarIcon } from './toolbar-icons.js';

export const stickers = [
  ['Island', 'island'],
  ['Football', 'ball'],
  ['Badminton Shuttlecock', 'birdie'],
  ['Pizza', 'pizza'],
  ['Gaming Controller', 'pad'],
];
export const stampSize = 60;
const art = new Map();

export function sticker(id) {
  if (!art.has(id)) {
    const image = new Image();
    image.src = new URL(`./playground/media/${id}.png`, import.meta.url);
    image.alt = '';
    art.set(id, image);
  }
  return art.get(id);
}

export function stampGraphic(id, attributes = {}) {
  if (id === 'pointer') return toolbarIcon(id, attributes);
  return svgElement('image', { href: sticker(id).src, preserveAspectRatio: 'xMidYMid meet', ...attributes });
}

// Rasterise once at cursor size. Native cursor images have platform size limits.
const cursors = new Map();
export function stampCursor(id) {
  if (id === 'pointer') {
    const svg = svgElement('svg', { xmlns: 'http://www.w3.org/2000/svg', width: 36, height: 36 });
    svg.append(toolbarIcon(id, { x: 2, y: 2, width: 32, height: 32, stroke: '#161616' }));
    return `url("data:image/svg+xml,${encodeURIComponent(svg.outerHTML)}") 18 18, crosshair`;
  }
  if (!cursors.has(id)) {
    const image = sticker(id);
    if (!image.naturalWidth) return 'crosshair';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    drawStamp(canvas.getContext('2d'), image, 24, 24, 48);
    cursors.set(id, `url("${canvas.toDataURL()}") 24 24, crosshair`);
  }
  return cursors.get(id);
}

export function drawStamp(ctx, image, x, y, size = stampSize) {
  const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
}
