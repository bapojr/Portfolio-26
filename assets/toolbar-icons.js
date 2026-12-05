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
  pointer: '<path d="m5 3 14 10-6 1 2.5 5.5-3 1.4L10 15l-5 4z"/><path d="m19 4 1.5-1.5M21 7h2"/>',
  island: '<path d="M3 17.1c2.4-2.5 6-3.5 9.5-3.3 3.6.1 6.6 1.1 8.5 3.4-5.9.6-12.2.8-18-.1Zm7.3-3.4c.4-3 1.6-5.3 3.4-7.5"/>'
    + '<path d="M13.7 6.2C11.6 3 8.8 2.9 6.6 4.4c3-.2 5 .7 7.1 1.8Zm0 0c.9-3 3.8-3.9 6-2.6-2.4.5-4.1 1.3-6 2.6Zm0 0c3.3-.4 5.7 1.2 6.6 3.5-2.2-1.4-4.2-2.2-6.6-3.5C11 5.8 8.4 7 7.6 9.2"/>'
    + '<path d="M5.5 20.4q1.5-.7 3.1 0t3.2 0m2.8.2q1.4-.7 2.8-.1t2.4-.1"/>',
  football: '<path d="M21.2 11.8c.2 5.2-3.9 9.3-9.1 9.5-5.1.2-9.4-3.7-9.4-9.1-.1-5.3 4-9.5 9.3-9.5 5.2 0 9 3.9 9.2 9.1Z"/>'
    + '<path d="m11.9 8 4.1 3-1.7 4.7-4.9-.1L8 11l3.9-3Zm0 0 .1-5.3M8 11l-4.7-1.9M16 11l4.8-1.6M9.4 15.6l-2.8 3.9m7.7-3.8 2.7 4.2"/>',
  shuttlecock: '<g transform="rotate(35 12 12)">'
    + '<path d="M8.7 15.1 5 5.2Q6.5 3.6 9 4.6q3-2.2 5.9-.1 2.1-1.1 4.2.4l-3.8 10.3m-6.6-.1 6.6.1-.3 2.6c-.2 1.9-1.6 3-3.2 3-1.8 0-3-1.2-3.1-3.2Z"/>'
    + '<path d="m9 4.6 1.6 7.1m4.3-7.2-1.4 7.3M7.4 11.7q4.5-.5 9.4.1"/></g>',
  pizza: '<path d="M3.1 7.3c3.7-5.1 12.1-6 17.6-2L12.9 21 3.1 7.3Zm2.2 2.6c3.2-3.7 9.6-4.7 13.9-2"/>'
    + '<path d="M11.5 11a1.4 1.4 0 1 1-2.8.1 1.4 1.4 0 0 1 2.8-.1Zm3.9 2.1a1.25 1.25 0 1 1-2.5-.1 1.25 1.25 0 0 1 2.5.1ZM11.8 15.5h.1"/>',
  gamepad: '<path d="M8.4 5.5c2.6.2 4.7.1 7.4-.1 2.9-.2 4.4 1.7 5.2 4.3l1.2 4.7c.8 3.6-1.7 5.3-4 2.8l-2.1-1.5c-2.4 1-5.2 1-8.1 0l-2.2 1.8c-2.2 2.4-4.7.7-3.9-2.8l1.2-4.8c.8-2.9 2.4-4.5 5.3-4.4Z"/>'
    + '<path d="M7.2 7.8v4.6M5 10.1l4.4-.1m8.1-2.3h.1m-2 2h.1m3.8 0h.1m-2.1 2h.1"/>'
    + '<path d="M11.4 13.2a1.15 1.15 0 1 1-2.3 0 1.15 1.15 0 0 1 2.3 0Zm3.6-.1a1.15 1.15 0 1 1-2.3.1 1.15 1.15 0 0 1 2.3-.1Z" stroke-width="1.18"/>',
};

// Crop each stamp independently while compensating for the change in stroke scale.
const stampFraming = {
  football: [1.95, 2, 20],
  shuttlecock: [2.7, 1.85, 19.3],
  pizza: [2.05, 2.1, 19.7],
  gamepad: [2.2, 2, 19.4],
};

export function toolbarIcon(name, attributes = {}) {
  const framing = stampFraming[name];
  const graphic = svgElement('svg', {
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.9',
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
    ...(framing && {
      viewBox: [...framing, framing[2]].join(' '),
      'stroke-width': 1.9 * framing[2] / 24,
      overflow: 'visible',
    }),
    ...attributes,
  });
  graphic.innerHTML = art[name];
  return graphic;
}
