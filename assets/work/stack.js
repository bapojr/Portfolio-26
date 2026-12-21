import { ease } from './painters.js';

// All measurements are in the artwork's common 1440 × 900 space.
const GUIDE = Object.freeze({ columns: 12, margin: 72, gutter: 24, fill: 'rgba(255, 32, 48, .12)' });
// Perspective in reference pixels (about 1500 CSS pixels on desktop).
const PLANES = [
  { depth: -235, turn: 2 },
  { depth: -112, turn: 1 },
  { depth: 8, turn: 0 },
  { depth: 90, turn: -1 },
];
const targets = [
  [453, 446, 734, 690, 0],
  [1090, 209, 455, 228, 0],
  [1090, 702, 455, 426, 0],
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
  const surface = add(components, 'surface');
  const topEdge = frame(surface, 'Components');
  const parts = targets.map(() => selection(components));
  parts[2].border.classList.add('stack-result');
  const bridge = add(components, 'bridge');
  const whole = frame(scene);
  return {
    scene,
    bridge,
    fills,
    baseEdge,
    topEdge,
    crop,
    rear,
    parts,
    whole,
    planes: [base, editor, layout, surface],
  };
}

// Flatten only after projection. Each local mask, frame and label shares
// its own plane matrix. Projection stays common across clipping contexts.
const camera = new DOMMatrix();
camera.m34 = -1 / 3340;
function positionStack(stack, tilt, lift) {
  const scale = mix(1, stack.scale, tilt ** 0.72);
  const origin = new DOMMatrix().translateSelf(720, 450 - stack.rise * tilt).multiplySelf(camera);
  function surface(depth, turn, x, y) {
    const z = depth * lift;
    return origin
      .translate(0, -z * 0.84, z * 0.62)
      .rotateSelf(0, 0, -24 * tilt)
      .rotateSelf(47 * tilt, 0, 0)
      .rotateSelf(0, 7 * tilt, 0)
      .scaleSelf(scale)
      .translateSelf(x - 720, y - 450)
      .rotateSelf(turn * lift, -turn * lift, turn * lift);
  }
  stack.planes.forEach((node, i) => {
    const { depth, turn } = PLANES[i];
    node.style.transform = surface(depth, turn, 720, 450).translateSelf(-720, -450).toString();
  });
  return surface;
}

// Lift a real subset of the cover within the same inspection window. The
// cutaway, selection and pointer stay together when their plate rotates.
function detail(world, art, spec) {
  const group = add(art, 'detail');
  const [x, y, w, h] = spec.rect;
  Object.assign(group.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  const origin = add(group, 'origin');
  origin.style.transform = `translate(${-x}px,${-y}px)`;
  for (const selector of spec.layers) origin.append(world.querySelector(selector).cloneNode(true));
  const border = spec.name && frame(group, spec.name);
  return (lift) => {
    const z = lift * spec.depth;
    group.style.transform = `perspective(2400px) translate3d(${0.12 * z}px,${-0.76 * z}px,${z}px) rotateX(${-6 * lift}deg) rotateZ(${spec.turn * lift}deg)`;
    if (border) border.style.opacity = lift;
  };
}

// Snapshot only the required artwork at mount, before its hover painter runs.
// Unwind the original group pose as a unit, preserving nested offsets and type.
function capture(world, { name, bounds, layers, slice, relief, depth, turn, opacity = 1 }) {
  const mask = document.createElement('div');
  mask.className = 'stack-mask';
  const art = world.cloneNode(false);
  art.style.perspective = 'none';
  art.style.clipPath = 'none';
  // The single checks drawer separates along its row boundary.
  if (slice) {
    const edge = bounds[1] + (slice === 'top' ? 0.5 : -0.5) * bounds[3];
    art.style.clipPath = slice === 'top' ? `inset(0 0 ${900 - edge}px)` : `inset(${edge}px 0 0)`;
  }
  art.style.opacity = opacity;
  for (const selector of layers) {
    const layer = world.querySelector(selector).cloneNode(true);
    layer.style.visibility = 'inherit';
    art.append(layer);
  }
  const raise = relief && detail(world, art, relief);
  mask.append(art);
  const [x, y, width, height, angle] = bounds;
  const origin = `rotate(${-angle}deg) translate(${-x}px, ${-y}px)`;
  return {
    mask,
    name,
    bounds,
    depth,
    turn,
    raise,
    fit(w, h, center) {
      const scale = w / width;
      const offset = center ? Math.max(0, (h - height * scale) / 2) : 0;
      art.style.transform = `translate(${w / 2}px, ${(height * scale) / 2 + offset}px) scale(${scale}) ${origin}`;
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
  const outer = (part) =>
    bleed >= 180 ? 'none' : `inset(-${bleed}px -${bleed}px -${part.cropped ? 0 : bleed}px round 21px)`;
  from.mask.style.clipPath = r === 0 ? outer(from) : `inset(0 0 0 ${percent}%)`;
  to.mask.style.clipPath = r === 1 ? outer(to) : `inset(0 ${100 - percent}% 0 0)`;
  blade.style.left = percent + '%';
  blade.style.opacity = Math.min(1, r * 16, (1 - r) * 16);
  const label = border.lastElementChild;
  const name = r < 0.5 ? from.name : to.name;
  if (label.textContent !== name) label.textContent = name;
}

// Map both ends of the original hand-drawn connector onto the projected
// anchor dots. No DOM measurements or independent animation clock.
function connect(stack, t) {
  const { bridge, connector, parts } = stack;
  if (!connector) return;
  const { start, end, incoming } = connector;
  const opacity = ease(0.59, 0.67, incoming ? t : 1 - t);
  bridge.style.opacity = opacity;
  if (!opacity) return;
  function project(part, [x, y]) {
    const art = incoming ? part.to : part.from;
    const [cx, cy, width, height] = art.bounds;
    const p = part.matrix.transformPoint(
      new DOMPoint(part.width * (0.5 + (x - cx) / width), (part.width * (height / 2 + y - cy)) / width),
    );
    return [p.x / p.w, p.y / p.w];
  }
  const [x, y] = project(parts[0], start);
  const [u, v] = project(parts[1], end);
  const angle = Math.atan2(v - y, u - x);
  const scale = Math.hypot(u - x, v - y) / Math.hypot(end[0] - start[0], end[1] - start[1]);
  // Stretch along the line of the two anchors, not across its thickness.
  const direction = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const thickness = Math.min(scale, parts[0].width / 760);
  bridge.style.transform = `translate(${x}px,${y}px) rotate(${angle}rad) scale(${scale},${thickness}) rotate(${-direction}rad) translate(${-start[0]}px,${-start[1]}px)`;
}

function paintHybrid(stack, t) {
  const tilt = between(t, 0.052, 0.355, 0.66, 0.948);
  const lift = between(t, 0.112, 0.365, 0.65, 0.906);
  const tint = ease(0.34, 0.66, t);
  const [, editor, layout] = stack.planes;
  const surface = positionStack(stack, tilt, lift);
  stack.fills[1].style.opacity = tint;
  const edges = between(t, 0.195, 0.323, 0.691, 0.813);
  stack.baseEdge.style.opacity = stack.topEdge.style.opacity = edges;
  stack.whole.style.opacity = between(t, 0.006, 0.045, 0.067, 0.125) + between(t, 0.875, 0.928, 0.956, 0.999);
  // Release the card's local edge gradually as it opens.
  const bleed = 300 * ease(0.04, 0.27, t) * (1 - ease(0.73, 0.96, t));
  stack.crop.style.clipPath = bleed === 300 ? 'none' : `inset(${-bleed}px round 26px)`;
  editor.style.opacity = between(t, 0.095, 0.265, 0.76, 0.923);
  layout.style.opacity = between(t, 0.14, 0.302, 0.73, 0.894);
  stack.rear.border.style.opacity = lift;
  revealPair(stack.rear, ease(0.38, 0.62, t));

  const alignment = between(t, 0.046, 0.314, 0.699, 0.959);
  stack.parts.forEach((part, k) => {
    const { group, border, from, to } = part;
    const r = ease(0.35 + 0.022 * k, 0.65 - 0.022 * k, t);
    let [x, y, w, h, angle] = from.bounds.map((a, i) => mix(mix(a, to.bounds[i], tint), targets[k][i], alignment));
    // Rejoin the two drawer slices at a common width and elevation.
    w += alignment * (mix(from.expandedWidth, to.expandedWidth, r) - targets[k][2]);
    if (k === 0) {
      // Fit portrait dashboards without cropping their controls.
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
    const depth = mix(from.depth, to.depth, r);
    const turn = mix(from.turn, to.turn, r);
    const matrix = surface(depth, turn, x, y)
      .rotateSelf(angle)
      .translateSelf(-w / 2, -h / 2);
    part.width = w;
    part.matrix = matrix;
    group.style.transform = matrix.toString();
    if (r < 1) from.raise?.(lift);
    if (r > 0) to.raise?.(lift);
    border.style.opacity = between(t, 0.042 + k * 0.013, 0.117 + k * 0.013, 0.861 + k * 0.011, 0.941 + k * 0.011);
    from.fit(w, h, k === 2);
    to.fit(w, h, k === 2);
    revealPair(part, r, 180 * (1 - ease(0.05, 0.78, alignment)));
  });
  connect(stack, t);
}

export function createStack(stage) {
  const stack = makeStack(stage);
  const art = [];
  let pair;
  return {
    register(index, button, world, mapping) {
      const workspace = capture(world, mapping.workspace);
      workspace.fit(1440, 900, false);
      const cover = button.querySelector('.direction-cover') ?? world;
      const link = mapping.connector;
      const connector = link && {
        ...link,
        images: link.layers.map((sel) => cover.querySelector(sel).cloneNode(true)),
      };
      const parts = mapping.parts.map((spec, i) => {
        const part = capture(cover, spec);
        part.shift = spec.shift ?? 0;
        part.cropped = spec.cropHeight != null;
        part.expandedWidth = spec.expandedWidth ?? targets[i][2];
        part.expandedHeight = spec.cropHeight ?? (part.expandedWidth * spec.bounds[3]) / spec.bounds[2];
        return part;
      });
      art[index] = { connector, workspace, parts, background: getComputedStyle(button).backgroundImage };
    },
    resize(button) {
      const bounds = button.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      // Budget the lift against the pinned viewport, independent of page scroll.
      const top = bounds.top - stage.closest('.work-viewport').getBoundingClientRect().top;
      const room = ((innerHeight - top - bounds.height) * 1440) / bounds.width;
      stack.scale = mix(0.65, 0.78, ease(12, 260, room));
      stack.rise = mix(121, 55, ease(12, 220, room));
      stack.scene.style.left = bounds.left - origin.left + 'px';
      stack.scene.style.top = bounds.top - origin.top + 'px';
      stack.scene.style.transform = `scale(${bounds.width / 1440})`;
    },
    show(index, t) {
      const a = art[index],
        b = art[index + 1];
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
        bind(stack.rear, a.workspace, b.workspace);
        stack.parts.forEach((part, i) => bind(part, a.parts[i], b.parts[i]));
      }
      paintHybrid(stack, t);
    },
  };
}
