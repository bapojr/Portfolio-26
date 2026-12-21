export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function visibleCanvas(surface) {
  const r = surface.parentElement.getBoundingClientRect();
  return {
    left: Math.max(0, r.left),
    top: Math.max(0, r.top),
    right: Math.min(innerWidth, r.right),
    bottom: Math.min(innerHeight, r.bottom),
  };
}

export function controls(root) {
  return [...root.querySelectorAll('.nav-group, [data-toolbar], .workspace-sidebar[data-open]')].map((el) =>
    el.getBoundingClientRect(),
  );
}

function points(r, area, blocks) {
  const left = Math.max(r.left, area.left),
    top = Math.max(r.top, area.top);
  const w = Math.min(r.right, area.right) - left,
    h = Math.min(r.bottom, area.bottom) - top;
  if (w <= 0 || h <= 0) return [];
  return [
    [0.5, 0.5],
    [0.2, 0.5],
    [0.8, 0.5],
    [0.5, 0.2],
    [0.5, 0.8],
    [0.2, 0.8],
    [0.8, 0.8],
    [0.8, 0.2],
    [0.2, 0.2],
  ]
    .map(([u, v]) => [left + w * u, top + h * v])
    .filter(
      ([x, y]) => !blocks.some((b) => x > b.left - 6 && x < b.right + 6 && y > b.top - 6 && y < b.bottom + 6),
    );
}

export function grabPoint(root, layer) {
  const r = layer.overlay.getBoundingClientRect();
  const area = visibleCanvas(root.querySelector('.canvas-surface'));
  const choices = points(r, area, controls(root));
  return (
    choices.find(([x, y]) => layer.element.contains(document.elementFromPoint(x, y))) ??
    choices[0] ?? [
      clamp(r.left + r.width / 2, area.left + 8, area.right - 8),
      clamp(r.top + r.height / 2, area.top + 8, area.bottom - 8),
    ]
  );
}

// Limit both axes together. A corner drag can expose half of each axis,
// or any asymmetric pair whose product still keeps a quarter in reach.
export function boundedOffset(surface, layer, x, y) {
  const area = visibleCanvas(surface);
  if (area.bottom <= area.top) return { x, y };
  const r = layer.overlay.getBoundingClientRect();
  const left = r.left - layer.offset.x,
    top = r.top - layer.offset.y;
  const { width: w, height: h } = r;
  if (!w || !h) return { x, y };
  const limit = (v, size, min, max) => clamp(v, min - size * 0.75, max - size * 0.25);
  let a = limit(left + x, w, area.left, area.right),
    b = limit(top + y, h, area.top, area.bottom);
  const fraction = (v, size, min, max) => Math.min(1, (v + size - min) / size, (max - v) / size);
  const fx = fraction(a, w, area.left, area.right),
    fy = fraction(b, h, area.top, area.bottom);
  if (fx * fy < 0.25) {
    const k = Math.sqrt(0.25 / (fx * fy));
    a = clamp(a, area.left - w * (1 - fx * k), area.right - w * fx * k);
    b = clamp(b, area.top - h * (1 - fy * k), area.bottom - h * fy * k);
  }
  const obstacles = controls(surface.closest('.workspace'));
  const free = (px, py) => points(new DOMRect(px, py, w, h), area, obstacles).length;
  if (!free(a, b)) {
    const candidates = obstacles
      .flatMap((o) => [
        [a, o.bottom + 10],
        [a, o.top - 10 - h],
        [o.left - w - 10, b],
        [o.right + 10, b],
      ])
      .filter(
        ([u, v]) =>
          fraction(u, w, area.left, area.right) * fraction(v, h, area.top, area.bottom) >= 0.25 && free(u, v),
      )
      .sort(([u, v], [s, t]) => Math.hypot(u - a, v - b) - Math.hypot(s - a, t - b));
    if (candidates.length) [a, b] = candidates[0];
  }
  return { x: a - left, y: b - top };
}

export function connectPortrait(root, selection) {
  const pin = root.querySelector('.portrait-pin'),
    card = root.querySelector('#portrait-comment');
  let open = false;
  function show(value) {
    if (open === value) return;
    open = value;
    pin.setAttribute('aria-expanded', value);
    card.setAttribute('aria-hidden', !value);
    root.toggleAttribute('data-comment', value);
    root.dispatchEvent(new Event('portrait-comment-change'));
    if (value) place();
  }
  function place() {
    if (!open) return;
    const r = pin.getBoundingClientRect();
    const w = card.offsetWidth,
      h = card.offsetHeight;
    card.style.left =
      clamp(r.right + w + 15 < innerWidth ? r.right + 7 : r.left - w - 7, 8, innerWidth - w - 8) + 'px';
    const beside = r.right + w + 15 < innerWidth || r.left > w + 15;
    card.style.top =
      clamp(beside ? r.top : r.top > h + 15 ? r.top - h - 7 : r.bottom + 7, 8, innerHeight - h - 8) + 'px';
  }
  pin.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && !e.buttons && !root.hasAttribute('data-opening')) show(true);
  });
  pin.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !pin.matches(':focus-visible')) show(false);
  });
  pin.addEventListener('focus', () => {
    if (pin.matches(':focus-visible')) show(true);
  });
  pin.addEventListener('blur', () => show(false));
  pin.addEventListener('click', (e) => show(e.pointerType === 'mouse' || e.detail === 0 || !open));
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (open && !pin.contains(e.target)) show(false);
    },
    true,
  );
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') show(false);
  });
  window.addEventListener(
    'scroll',
    () => {
      if (open) show(false);
    },
    { passive: true },
  );
  selection.subscribe((state) => {
    pin.disabled = state.tool !== 'select';
    if (open && pin.disabled) show(false);
    else place();
  });
}
