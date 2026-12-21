import { ease } from './painters.js';

// Orthographic projection, in the native coordinates of every cover.
const W = 1440, H = 900;
const PITCH = 54.5, ROLL = -34, STEP = 159;
const GUIDE = { columns: 12, margin: 72, gutter: 24 };
const between = (t, a, b, c, d) => ease(a, b, t) * (1 - ease(c, d, t));
const radians = (degrees) => degrees * Math.PI / 180;

function add(parent, name) {
  const node = document.createElement('div');
  node.className = 'stack-' + name;
  parent.append(node);
  return node;
}

function makeStack(stage) {
  const scene = add(stage, 'scene');
  scene.hidden = true;
  scene.setAttribute('aria-hidden', 'true');
  const planes = ['base', 'layout', 'visual', 'interface', 'detail', 'guides'].map((name, i) => {
    const node = add(scene, 'plane');
    node.classList.add('stack-' + name);
    const content = add(node, 'content');
    const frame = add(node, 'frame');
    const label = add(frame, 'label');
    const title = ['Background', 'Layout grid', '', '', '', 'Guides'][i];
    if (title) label.textContent = '0' + (i + 1) + ' ' + title;
    return { node, content, label };
  });
  const fills = [add(planes[0].content, 'fill'), add(planes[0].content, 'fill')];
  const grid = planes[1].content;
  Object.assign(grid.style, {
    gridTemplateColumns: 'repeat(' + GUIDE.columns + ', 1fr)',
    columnGap: GUIDE.gutter + 'px',
    paddingInline: GUIDE.margin + 'px',
  });
  for (let i = 0; i < GUIDE.columns; i++) add(grid, 'column');
  // Dimension the two real inset guides without duplicating any product text.
  for (const side of ['left', 'right']) {
    const guide = add(planes.at(-1).content, 'inset');
    guide.style[side] = GUIDE.margin + 'px';
    add(guide, 'measure').textContent = GUIDE.margin;
  }
  const parts = planes.slice(2, 5);
  for (const part of parts) part.blade = add(part.node, 'blade');
  const bridge = add(scene, 'bridge');
  return { scene, planes, fills, parts, bridge };
}

// Project a common parent matrix and translate only its local Z coordinate.
// Flatten each plane after projection so the reveal masks cannot flatten the stack.
function positionStack(stack, tilt, lift) {
  const pitch = PITCH * tilt, roll = ROLL * tilt;
  const x = radians(pitch), z = radians(-roll);
  const half = (stack.planes.length - 1) / 2;
  const step = STEP * lift;
  const width = W * Math.cos(z) + H * Math.sin(z);
  const height = (W * Math.sin(z) + H * Math.cos(z)) * Math.cos(x)
    + 2 * half * step * Math.sin(x);
  // Fit the projected corners in the column, reserving room for the
  // bottom label. Use only geometry cached at resize, never scroll-time reads.
  const bottom = Math.min(stack.bottom - 58 * lift, H + 230 * lift);
  const space = bottom - stack.top;
  const scale = Math.min((W + (stack.peakWidth - W) * tilt) / width, space / height);
  const floor = bottom - height * scale / 2;
  const center = Math.min(floor, H / 2 + (floor - H / 2) * tilt);
  const camera = new DOMMatrix().translateSelf(W / 2 + stack.pan * tilt, center)
    .rotateSelf(pitch, 0, 0).rotateSelf(0, 0, roll).scaleSelf(scale, scale, scale);
  stack.planes.forEach((plane, i) => {
    plane.matrix = camera.translate(-W / 2, -H / 2, (i - half) * step);
    plane.node.style.transform = plane.matrix.toString();
  });
}

// The two endpoints live on different sheets. Carry the original stroke
// with the claim and shear it just enough to reach the moving source dot.
function connect({ bridge, connector, parts }, t) {
  if (!connector) return;
  const { start, end, incoming } = connector;
  const opacity = ease(0.59, 0.67, incoming ? t : 1 - t);
  bridge.style.opacity = opacity;
  if (!opacity) return;
  const claim = parts[start.plane].matrix;
  const dy = parts[end.plane].matrix.m42 - claim.m42;
  const slope = dy / (end.x - start.x);
  const line = DOMMatrix.fromMatrix(claim);
  line.m12 += slope;
  line.m42 -= start.x * slope;
  bridge.style.transform = line.toString();
}

// Reuse the complete coordinate system, including the artwork's own offsets,
// rotations and typography. Capture before the independent hover painter starts.
function capture(cover, { name, layers, slice }) {
  const mask = document.createElement('div');
  mask.className = 'stack-mask';
  const art = cover.cloneNode(false);
  art.style.transform = 'none';
  art.style.perspective = 'none';
  art.style.clipPath = slice || 'none';
  for (const selector of layers) art.append(cover.querySelector(selector).cloneNode(true));
  mask.append(art);
  return { mask, name };
}

function paintHybrid(stack, t) {
  const tilt = between(t, .025, .31, .69, .975);
  const lift = between(t, .105, .34, .66, .895);
  positionStack(stack, tilt, lift);
  stack.scene.style.setProperty('--separation', lift);
  stack.scene.style.setProperty('--labels', ease(.55, .93, lift));
  stack.fills[1].style.opacity = ease(.34, .66, t);
  stack.parts.forEach(({ from, to, label, blade }, i) => {
    const r = ease(.35 + .018 * i, .614 + .018 * i, t);
    const percent = 100 * r;
    from.mask.style.clipPath = 'inset(0 0 0 ' + percent + '%)';
    to.mask.style.clipPath = 'inset(0 ' + (100 - percent) + '% 0 0)';
    blade.style.transform = 'translateX(' + W * r + 'px)';
    blade.style.opacity = Math.min(1, r * 16, (1 - r) * 16);
    const name = '0' + (i + 3) + ' ' + (r < .5 ? from.name : to.name);
    if (label.textContent !== name) label.textContent = name;
  });
  connect(stack, t);
}

export function createStack(stage) {
  const stack = makeStack(stage);
  const art = [];
  let pair;
  return {
    register(index, button, world, mapping) {
      const cover = button.querySelector('.direction-cover') ?? world;
      const link = mapping.connector;
      const connector = link && {
        ...link,
        images: link.layers.map((sel) => cover.querySelector(sel).cloneNode(true)),
      };
      const parts = mapping.parts.map((spec) => capture(cover, spec));
      art[index] = { connector, parts, background: getComputedStyle(button).backgroundImage };
    },
    resize(button) {
      const bounds = button.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      const viewport = stage.closest('.work-viewport');
      const unit = bounds.width / W;
      stack.top = (viewport.querySelector('.work-intro p').getBoundingClientRect().bottom + 3 - bounds.top) / unit;
      stack.bottom = (viewport.getBoundingClientRect().bottom - 5 - bounds.top) / unit;
      stack.peakWidth = Math.min(bounds.width * 1.03, innerHeight * .832) / unit;
      stack.pan = Math.min(74, (innerWidth - bounds.right - 24) / unit + (W - stack.peakWidth) / 2);
      stack.scene.style.left = bounds.left - origin.left + 'px';
      stack.scene.style.top = bounds.top - origin.top + 'px';
      stack.scene.style.transform = 'scale(' + unit + ')';
    },
    show(index, t) {
      const a = art[index], b = art[index + 1];
      const visible = t > 0 && t < 1 && !!a && !!b;
      stack.scene.hidden = !visible;
      stage.toggleAttribute('data-transforming', visible);
      if (!visible) return;
      if (pair !== index) {
        pair = index;
        stack.fills[0].style.background = a.background;
        stack.fills[1].style.background = b.background;
        stack.connector = a.connector || (b.connector && { ...b.connector, incoming: true });
        stack.bridge.replaceChildren(...(stack.connector?.images ?? []));
        stack.parts.forEach((part, i) => {
          part.from = a.parts[i];
          part.to = b.parts[i];
          part.content.replaceChildren(part.from.mask, part.to.mask);
        });
      }
      paintHybrid(stack, t);
    },
  };
}
