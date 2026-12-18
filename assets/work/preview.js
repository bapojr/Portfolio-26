import { mountArtwork, ease } from './painters.js';

// Scroll depth and product detail are independent inputs to each original painter.
export function createPreview(button, project, reduced) {
  let paint, world, loading, exit;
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
    const destination = button.ariaPressed === 'true' ? project.duration : 0;
    depth += (target - depth) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 58));
    if (Math.abs(target - depth) < 0.0006) depth = target;
    // One playhead in milliseconds. Release from the last rendered frame,
    // even when interrupted, without changing the scroll integrator above.
    if (reduced.matches) detail = destination;
    else if (destination) detail = Math.min(destination, detail + dt);
    else if (exit && detail) {
      const elapsed = now - exit.start;
      detail = exit.from * (1 - ease(0, exit.duration, elapsed));
    }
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
    // Pre-decode the hidden detail artwork while the resting pose is on screen.
    await Promise.allSettled([...world.querySelectorAll('img')].map((image) => image.decode()));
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
      exit = open
        ? null
        : {
            from: detail,
            start: performance.now(),
            duration: Math.min(520, 130 + detail * 0.42),
          };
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
  let current, dismissed;
  function dismiss() {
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
        if (event.pointerType !== 'mouse' || current === preview || dismissed === preview) return;
        if (button.matches(':hover') && !button.closest('[inert]')) open(preview);
      },
      { signal },
    );
    function leave(event) {
      if (event.pointerType === 'touch') return;
      if (dismissed === preview) dismissed = null;
      if (current === preview) dismiss();
    }
    button.addEventListener('pointerleave', leave, { signal });
    button.addEventListener('pointercancel', leave, { signal });
    button.addEventListener('blur', leave, { signal });
    button.addEventListener(
      'click',
      () => {
        if (current === preview) {
          dismissed = preview;
          dismiss();
        } else open(preview);
      },
      { signal },
    );
  }
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && current) {
        event.preventDefault();
        dismissed = current;
        dismiss();
      }
    },
    { capture: true, signal },
  );
  return () => {
    dismissed = null;
    dismiss();
  };
}
