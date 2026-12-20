import { ease } from './painters.js';

// All measurements are in the artwork's common 1440 × 900 space.
const GUIDE = Object.freeze({ columns: 12, margin: 72, gutter: 24, fill: 'rgba(255, 32, 48, .12)' });
const STACK = Object.freeze({ pitch: 49, rotation: -10, scale: .814, spacing: 116 });
const targets = [
  [453, 446, 734, 690, 0],
  [1114, 209, 455, 228, 0],
  [1114, 609, 455, 426, 0],
];
const mix = (a, b, t) => a + (b - a) * t;
const between = (t, a, b, c, d) => ease(a, b, t) * (1 - ease(c, d, t));

function add(parent, name) {
  const node = document.createElement('div');
  node.className = 'stack-' + name;
  parent.append(node);
  return node;
}

function frame(parent, label = '') {
  const border = add(parent, 'frame');
  border.innerHTML = '<i></i>'.repeat(4) + '<span></span>';
  border.lastElementChild.textContent = label;
  return border;
}

function addLayoutGuide(layer) {
  const grid = add(layer, 'columns');
  Object.assign(grid.style, {
    gridTemplateColumns: 'repeat(' + GUIDE.columns + ', 1fr)',
    gap: GUIDE.gutter + 'px',
    paddingInline: GUIDE.margin + 'px',
  });
  for (let i = 0; i < GUIDE.columns; i++) add(grid, 'column').style.background = GUIDE.fill;
  frame(layer, 'Layout guide');
}

function selection(parent) {
  const group = add(parent, 'part');
  const inside = add(group, 'window');
  return { group, inside, border: frame(group), blade: add(group, 'blade') };
}

function makeStack(stage) {
  const scene = add(stage, 'scene');
  scene.hidden = true;
  scene.setAttribute('aria-hidden', 'true');
  const base = add(scene, 'base');
  const fills = [add(base, 'fill'), add(base, 'fill')];
  const baseEdge = frame(base, 'Background');
  const crop = add(scene, 'crop');
  const editor = add(crop, 'editor');
  const rear = selection(editor);
  const layout = add(crop, 'layout');
  addLayoutGuide(layout);
  const components = add(crop, 'components');
  const topEdge = frame(components, 'Components');
  const parts = targets.map(() => selection(components));
  const whole = frame(scene);
  return { scene, fills, baseEdge, topEdge, crop, rear, parts, whole, planes: [base, editor, layout, components] };
}

function positionStack(planes, tilt, open) {
  const projection = `rotateX(${STACK.pitch * tilt}deg) rotateZ(${STACK.rotation * tilt}deg)`;
  const scale = mix(1, STACK.scale, tilt);
  const middle = (planes.length - 1) / 2;
  planes.forEach((plane, index) => {
    const z = (index - middle) * STACK.spacing * open;
    plane.style.transform = `${projection} translateZ(${z}px) scale(${scale})`;
  });
}

// Snapshot only the required artwork at mount, before its hover painter runs.
// Unwind the original group pose as a unit, preserving nested offsets and type.
function capture(world, { name, bounds, layers, slice, opacity = 1 }) {
  const mask = document.createElement('div');
  mask.className = 'stack-mask';
  const art = world.cloneNode(false);
  art.style.perspective = 'none';
  art.style.clipPath = 'none';
  // The single checks drawer separates along its row boundary.
  if (slice) {
    const edge = bounds[1] + (slice === 'top' ? .5 : -.5) * bounds[3];
    art.style.clipPath = slice === 'top' ? `inset(0 0 ${900 - edge}px)` : `inset(${edge}px 0 0)`;
  }
  art.style.opacity = opacity;
  for (const selector of layers) {
    const layer = world.querySelector(selector).cloneNode(true);
    layer.style.visibility = 'inherit';
    art.append(layer);
  }
  mask.append(art);
  const [x, y, width, height, angle] = bounds;
  const origin = `rotate(${-angle}deg) translate(${-x}px, ${-y}px)`;
  return {
    mask, name, bounds,
    fit(w, h, center) {
      const scale = w / width;
      const offset = center ? Math.max(0, (h - height * scale) / 2) : 0;
      art.style.transform = `translate(${w / 2}px, ${height * scale / 2 + offset}px) scale(${scale}) ${origin}`;
    },
  };
}

function bind(part, from, to) {
  part.inside.replaceChildren(from.mask, to.mask);
  part.from = from;
  part.to = to;
}

// Both clipping windows and the handled divider use the same local coordinates.
function revealPair({ from, to, blade, border }, r, bleed = 0) {
  const percent = 100 * r;
  // Shadows may extend beyond the card during lift, but a long document
  // must end at its lower selection edge as the frame gets shorter.
  const outer = (part) => bleed >= 180 ? 'none' :
    `inset(-${bleed}px -${bleed}px -${part.cropped ? 0 : bleed}px round 21px)`;
  from.mask.style.clipPath = r === 0 ? outer(from) : `inset(0 0 0 ${percent}%)`;
  to.mask.style.clipPath = r === 1 ? outer(to) : `inset(0 ${100 - percent}% 0 0)`;
  blade.style.left = percent + '%';
  blade.style.opacity = Math.min(1, r * 16, (1 - r) * 16);
  const label = border.lastElementChild;
  const name = r < .5 ? from.name : to.name;
  if (label.textContent !== name) label.textContent = name;
}

function paintHybrid(stack, t) {
  const tilt = between(t, .072, .335, .703, .952);
  const lift = between(t, .114, .349, .696, .916);
  const tint = ease(.34, .66, t);
  const [, editor, layout] = stack.planes;
  positionStack(stack.planes, tilt, lift);
  stack.fills[1].style.opacity = tint;
  const edges = between(t, .195, .323, .691, .813);
  stack.baseEdge.style.opacity = stack.topEdge.style.opacity = edges;
  stack.whole.style.opacity = between(t, .006, .045, .067, .125) + between(t, .875, .928, .956, .999);
  stack.crop.style.overflow = tilt > .64 ? 'visible' : 'hidden';
  editor.style.opacity = between(t, .095, .265, .76, .923);
  layout.style.opacity = between(t, .14, .302, .73, .894);
  stack.rear.border.style.opacity = lift;
  revealPair(stack.rear, ease(.38, .62, t));

  const alignment = between(t, .046, .314, .699, .959);
  stack.parts.forEach((part, k) => {
    const { group, border, from, to } = part;
    const r = ease(.35 + .022 * k, .65 - .022 * k, t);
    let [x, y, w, h, angle] = from.bounds.map((a, i) =>
      mix(mix(a, to.bounds[i], tint), targets[k][i], alignment),
    );
    // Crop the long manuscript as it lifts. All other cards retain their aspect ratios.
    if (k === 0) {
      // Fit portrait dashboards on the same plane without cropping their controls.
      w += alignment * (mix(from.expandedWidth, to.expandedWidth, r) - targets[k][2]);
      group.style.setProperty('--separation', alignment);
      const start = mix(from.bounds[3], from.expandedHeight, alignment);
      const end = mix(to.bounds[3], to.expandedHeight, alignment);
      h = mix(start, end, r);
    } else {
      h = w * mix(from.bounds[3] / from.bounds[2], to.bounds[3] / to.bounds[2], r);
      y += alignment * mix(from.shift, to.shift, r);
    }
    group.style.width = w + 'px';
    group.style.height = h + 'px';
    group.style.transform = `translate3d(${x - w / 2}px,${y - h / 2}px,0) rotateZ(${angle}deg)`;
    group.style.boxShadow = `0 ${25 + 12 * lift}px 65px -16px rgba(33,45,70,${(.23 + .05 * lift) * alignment})`;
    part.inside.style.backgroundColor = `rgba(255,255,255,${alignment})`;
    border.style.opacity = between(t, .042 + k * .013, .117 + k * .013, .861 + k * .011, .941 + k * .011);
    from.fit(w, h, k === 2);
    to.fit(w, h, k === 2);
    revealPair(part, r, 180 * (1 - ease(.05, .78, alignment)));
  });
}

export function createStack(stage) {
  const stack = makeStack(stage);
  const art = [];
  let pair;
  return {
    register(index, button, world, mapping) {
      const workspace = capture(world, mapping.workspace);
      workspace.fit(1440, 900, false);
      const parts = mapping.parts.map((spec, i) => {
        const part = capture(button.querySelector('.direction-cover') ?? world, spec);
        part.shift = spec.shift ?? 0;
        part.cropped = spec.cropHeight != null;
        part.expandedWidth = spec.expandedWidth ?? targets[i][2];
        part.expandedHeight = spec.cropHeight ?? part.expandedWidth * spec.bounds[3] / spec.bounds[2];
        return part;
      });
      art[index] = { workspace, parts, background: getComputedStyle(button).backgroundImage };
    },
    resize(button) {
      const bounds = button.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      stack.scene.style.left = bounds.left - origin.left + 'px';
      stack.scene.style.top = bounds.top - origin.top + 'px';
      stack.scene.style.transform = `scale(${bounds.width / 1440})`;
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
        bind(stack.rear, a.workspace, b.workspace);
        stack.parts.forEach((part, i) => bind(part, a.parts[i], b.parts[i]));
      }
      paintHybrid(stack, t);
    },
  };
}
