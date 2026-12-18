import { mountArtwork, ease } from './painters.js';

// Scroll depth and product detail are independent inputs to each original painter.
export function createPreview(button, project, reduced) {
  let paint, world, loading;
  let depth = 0,
    target = 0,
    detail = 0;
  let frame = 0,
    last = 0;

  function resize() {
    if (world) world.style.transform = `scale(${button.getBoundingClientRect().width / 1440})`;
  }

  function tick(now) {
    frame = 0;
    const dt = last ? Math.min(130, Math.max(1, now - last)) : 16;
    const destination = Number(button.ariaPressed === 'true');
    const step = reduced.matches ? 1 : dt / project.duration;
    depth += (target - depth) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 58));
    if (Math.abs(target - depth) < 0.0006) depth = target;
    detail += Math.max(-step, Math.min(step, destination - detail));
    paint(depth, detail);
    last = now;
    if (depth !== target || detail !== destination) wake();
    else last = 0;
  }

  function wake() {
    if (paint && !frame) frame = requestAnimationFrame(tick);
  }

  async function mount() {
    const artwork = await project.artwork();
    button.innerHTML = artwork.default;
    world = button.firstElementChild;
    paint = mountArtwork(world, project.painter);
    resize();
    depth = target;
    paint(depth, detail);
    wake();
  }

  return {
    button,
    resize,
    load() {
      loading ??= mount();
    },
    inspect(open) {
      button.ariaPressed = String(open);
      wake();
    },
    progress(t) {
      const value = reduced.matches ? 0 : ease(0.012, 0.405, t) * (1 - ease(0.61, 0.99, t));
      if (value === target) return;
      target = value;
      wake();
    },
  };
}

export function connectInteraction(previews, signal) {
  let current,
    pending,
    restUntil = 0;
  function dismiss() {
    clearTimeout(pending);
    pending = undefined;
    current?.inspect(false);
    current = null;
  }
  function open(preview) {
    dismiss();
    current = preview;
    current.inspect(true);
    current.load();
  }

  for (const preview of previews) {
    const { button } = preview;
    // Only movement can start hover. Scrolling under a stationary mouse
    // can fire pointerenter, and the first real move can have zero delta.
    button.addEventListener(
      'pointermove',
      (event) => {
        if (
          event.pointerType !== 'mouse' ||
          current === preview ||
          pending ||
          performance.now() < restUntil
        )
          return;
        pending = setTimeout(() => {
          pending = undefined;
          if (button.matches(':hover')) open(preview);
        }, 160);
      },
      { signal },
    );
    function leave(event) {
      if (event.pointerType === 'touch') return;
      if (!current || current === preview) dismiss();
    }
    button.addEventListener('pointerleave', leave, { signal });
    button.addEventListener('pointercancel', leave, { signal });
    button.addEventListener('blur', leave, { signal });
    button.addEventListener(
      'click',
      () => {
        if (current === preview) dismiss();
        else open(preview);
        restUntil = performance.now() + 420;
      },
      { signal },
    );
  }
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && (current || pending)) {
        event.preventDefault();
        dismiss();
        restUntil = performance.now() + 420;
      }
    },
    { capture: true, signal },
  );
  return () => {
    restUntil = performance.now() + 155;
    dismiss();
  };
}
