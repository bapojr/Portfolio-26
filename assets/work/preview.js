import { mountArtwork, ease, RETURN_MS } from './painters.js';

const HOLD = 1350;
const REST = 400;

// Scroll depth and product detail are independent inputs to each original painter.
export function createPreview(button, project, reduced) {
  const article = button.closest('article');
  const returnAt = project.duration + HOLD;
  const end = returnAt + RETURN_MS;
  let paint, world, loading, exit;
  let repeat = false,
    suspended = false,
    stale = false;
  let depth = 0,
    target = 0,
    position = 0;
  let frame = 0,
    last = 0;

  function resize() {
    if (world) world.style.transform = `scale(${button.getBoundingClientRect().width / 1440})`;
  }

  // Negative time is the pause at the opening pose. During both pauses
  // the clock advances without repainting the illustration.
  function pose() {
    if (position > returnAt) return position;
    return Math.min(project.duration, Math.max(0, position));
  }

  function tick(now) {
    frame = 0;
    const dt = last ? Math.min(130, Math.max(1, now - last)) : 16;
    const before = pose();
    const previousDepth = depth;
    depth += (target - depth) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 58));
    if (Math.abs(target - depth) < 0.0006) depth = target;

    const open = button.ariaPressed === 'true';
    const loop = open && repeat && !reduced.matches;
    if (reduced.matches) {
      position = open ? project.duration : 0;
      exit = null;
    } else if (open) {
      position += dt;
      if (!loop) position = Math.min(project.duration, position);
      else if (position >= end) position = position - end - REST;
    } else if (exit) {
      const progress = ease(0, exit.duration, now - exit.start);
      // An interrupted return continues toward home, never back through
      // the completed state. Re-entry picks up the very same playhead.
      position = exit.from + (exit.to - exit.from) * progress;
      if (progress === 1) {
        position = 0;
        exit = null;
      }
    }

    const after = pose();
    if (stale || previousDepth !== depth || before !== after) {
      stale = false;
      paint(depth, Math.min(after, project.duration), after > returnAt ? after - returnAt : null);
    }
    last = now;
    if (depth !== target || loop || exit || (open && position < project.duration)) wake();
    else last = 0;
  }

  function wake() {
    if (paint && !frame && !suspended) frame = requestAnimationFrame(tick);
  }

  function suspend(value) {
    if (suspended === value) return;
    suspended = value;
    if (value) {
      cancelAnimationFrame(frame);
      last = frame = 0;
    } else wake();
  }

  async function mount() {
    const artwork = await project.artwork();
    button.innerHTML = artwork.default;
    world = button.firstElementChild;
    paint = mountArtwork(world, project.painter);
    resize();
    depth = target;
    paint(depth, 0);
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
    suspend,
    inspect(open, hover = false) {
      button.ariaPressed = String(open);
      repeat = hover;
      exit = null;
      if (!open) {
        position = pose();
        if (position > 0 && !reduced.matches) {
          const to = position > returnAt ? end : 0;
          exit = {
            from: position,
            to,
            start: performance.now(),
            duration: Math.min(520, 130 + Math.abs(to - position) * 0.42),
          };
        }
      }
      wake();
    },
    progress(t) {
      // Freeze the outgoing artwork during the existing project fade.
      // Restore its scroll pose before it can be presented again.
      if (article.inert && (position || exit)) {
        cancelAnimationFrame(frame);
        frame = last = position = 0;
        button.ariaPressed = 'false';
        repeat = false;
        exit = null;
        stale = true;
      }
      if (stale && !article.inert) {
        depth = target;
        wake();
      }
      const value = reduced.matches ? 0 : ease(0.012, 0.405, t) * (1 - ease(0.61, 0.99, t));
      if (value === target) return;
      target = value;
      if (!stale || !article.inert) wake();
    },
  };
}

export function connectInteraction(previews, signal) {
  let current, dismissed, hovering;
  function dismiss() {
    current?.inspect(false);
    current = null;
    hovering = false;
  }
  function open(preview, hover = false) {
    dismiss();
    current = preview;
    hovering = hover;
    current.inspect(true, hover);
    current.load();
  }

  const offscreen = new Set();
  function sync(preview) {
    const outside = offscreen.has(preview);
    if (
      current === preview &&
      (outside || (hovering && !document.hidden && !preview.button.matches(':hover')))
    ) {
      dismiss();
    }
    preview.suspend(document.hidden || outside);
  }

  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const preview = previews.find((p) => p.button === entry.target);
      if (entry.isIntersecting) offscreen.delete(preview);
      else offscreen.add(preview);
      sync(preview);
    }
  });
  document.addEventListener('visibilitychange', () => previews.forEach(sync), { signal });
  signal.addEventListener(
    'abort',
    () => {
      visibility.disconnect();
      previews.forEach((preview) => preview.suspend(true));
    },
    { once: true },
  );

  for (const preview of previews) {
    visibility.observe(preview.button);
    const { button } = preview;
    // Only movement can start hover. Scrolling under a stationary mouse
    // can fire pointerenter, and the first real move can have zero delta.
    button.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse' || current === preview || dismissed === preview) return;
        if (button.matches(':hover') && !button.closest('[inert]')) open(preview, true);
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
          dismissed = button.matches(':hover') ? preview : null;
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
        dismissed = current.button.matches(':hover') ? current : null;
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
