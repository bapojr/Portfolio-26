const svgNamespace = 'http://www.w3.org/2000/svg';

export function svgElement(tag, attributes = {}) {
  const node = document.createElementNS(svgNamespace, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

const art = {
  select: '<path d="M5 3l14 11-6.5.8 2.8 5.5-3 1.4-2.6-5.6-4.7 4z"/>',
  hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5.5c0 4.2-2.6 7-7 7h-1c-2.5 0-4-.9-5.4-2.8L3 14.2a1.6 1.6 0 0 1 2.5-2l2.5 2.5"/>',
  marker: '<path d="m3 14 12-12 7 7-12 12-5-1-2-6Zm10-10 7 7M5 20l-2 2"/>',
  stamp: '<path d="M5 15.5h3c.8 0 .9-.8.9-1.6 0-1.9-2-2.7-2-5.6a5.1 5.1 0 1 1 10.2 0c0 2.9-2 3.7-2 5.6 0 .8.1 1.6.9 1.6h3a1.8 1.8 0 0 1 1.8 1.8V21H3.2v-3.7A1.8 1.8 0 0 1 5 15.5ZM3.2 18.6h17.6"/>',
  eraser: '<path d="m3 16 11-12 6 6-8.5 9H6l-3-3Zm8.5 3H21"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
  clear: '<path d="M4 6h16m-11 0V3h6v3M7 6l.9 15h8.2L17 6"/>',
  pointer: '<path d="m5 3 14 10-6 1 2.5 5.5-3 1.4L10 15l-5 4z"/><path d="m19 4 1.5-1.5M21 7h2"/>',
  line: '<path d="M4 20 20 4"/>',
  rectangle: '<rect x="4" y="4" width="16" height="16" rx="1"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  undo: '<path d="M4 9h10a5 5 0 0 1 0 10h-2M9 4 4 9l5 5"/>',
  redo: '<path d="M20 9H10a5 5 0 0 0 0 10h2M15 4l5 5-5 5"/>',
};

export function toolbarIcon(name, attributes = {}) {
  const graphic = svgElement('svg', {
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.9',
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
    ...attributes,
  });
  graphic.innerHTML = art[name];
  return graphic;
}
