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
  clear: '<path d="M4 6h16m-11 0V3h6v3M7 6l.9 15h8.2L17 6"/>',
  sparkles: '<path d="M9 4c.7 5 1.5 6 5 7-3.5 1-4.3 2-5 7-.7-5-1.5-6-5-7 3.5-1 4.3-2 5-7ZM18 2c.3 2.6 1 3.5 3 4-2 .7-2.7 1.5-3 4-.4-2.5-1-3.3-3-4 2-.5 2.6-1.4 3-4Zm0 14v5m-2.5-2.5h5"/>',
  pointer: '<path d="m5 3 14 10-6 1 2.5 5.5-3 1.4L10 15l-5 4z"/><path d="m19 4 1.5-1.5M21 7h2"/>',
  frame: '<path d="M6 6h12v12H6z"/><rect x="3.5" y="3.5" width="4" height="4" rx=".4" fill="white"/><rect x="16.5" y="3.5" width="4" height="4" rx=".4" fill="white"/><rect x="3.5" y="16.5" width="4" height="4" rx=".4" fill="white"/><rect x="16.5" y="16.5" width="4" height="4" rx=".4" fill="white"/>',
  smile: '<path d="M21 11.5a9 9 0 1 1-18 .3 9 9 0 0 1 18-.3ZM8 13.5c.9 1.7 2.3 2.5 4 2.5s3.1-.8 4-2.5M9 9v1m6-1v1"/>',
  star: '<path d="m12 2.5 2.7 6.1 6.7.8-5 4.5 1.5 6.6-5.9-3.4-5.9 3.4 1.5-6.6-5-4.5 6.7-.8z"/>',
  check: '<path d="M3 13c2.2.7 4.1 2.1 5.5 4.5 3.2-5.7 7.1-9.2 12.5-12M8.5 17.5C11.6 12 15.9 8.2 21 6"/>',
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
