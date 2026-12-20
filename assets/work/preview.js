import { mountCover } from './covers.js';
import { mountArtwork, ease, RETURN_MS } from './painters.js';

const HOLD = 1350;
const REST = 400;

// Scroll depth and product detail are independent inputs to each original painter.
export function createPreview(button, project, reduced, register) {
  let locked = false;
  const returnAt = project.duration + HOLD;
  const end = returnAt + RETURN_MS;
  let paint, world, loading, exit;
  let repeat = false,
    suspended = false,
    frozen = 0;
  let depth = 0,
    target = 0,
    position = 0;
  let frame = 0,
    last = 0;

  function resize() {
    if (!world) return;
    const scale = `scale(${button.getBoundingClientRect().width / 1440})`;
    for (const layer of button.children) layer.style.transform = scale;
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
    if (previousDepth !== depth || before !== after) {
      paint(depth, Math.min(after, project.duration), after > returnAt ? after - returnAt : null);
    }
    last = now;
    if (depth !== target || loop || exit || (open && position < project.duration)) wake();
    else last = 0;
  }

  function wake() {
    if (paint && !frame && !suspended && !locked) frame = requestAnimationFrame(tick);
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
    paint = mountCover(button, world, project.id, mountArtwork(world, project.painter ?? artwork.painter));
    resize();
    paint(0, 0);
    register(world);
    depth = target;
    if (depth) paint(depth, 0);
    // Pre-decode the hidden detail artwork while the resting pose is on screen.
    await Promise.allSettled([...button.querySelectorAll('img')].map((image) => image.decode()));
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
    // Freeze any visible hover pose. Scroll, rather than a timer, wipes it
    // away over the first part of the lift. Never run two painters at once.
    lock(value, distance) {
      if (value && !locked) {
        cancelAnimationFrame(frame);
        frozen = pose();
        button.setAttribute('aria-disabled', 'true');
        button.ariaPressed = 'false';
        repeat = false;
        exit = null;
        frame = last = position = 0;
      }
      if (!value && locked) button.removeAttribute('aria-disabled');
      locked = value;
      if (frozen) {
        const wipe = ease(0, .115, distance);
        if (locked && wipe < 1) {
          button.toggleAttribute('data-handoff', true);
          button.style.clipPath = `inset(0 0 ${100 * wipe}% 0)`;
        } else {
          button.removeAttribute('data-handoff');
          button.style.removeProperty('clip-path');
          if (!locked && distance === 0) {
            // The visitor reversed before finishing the handoff.
            position = frozen;
            this.inspect(false);
          } else paint?.(0, 0);
          frozen = 0;
        }
      }
    },
    flatten() {
      if (!depth && !target) return;
      depth = target = 0;
      paint?.(0, 0);
    },
    progress(t) {
      // Independent document flow on narrow screens retains its original depth.
      const value = reduced.matches ? 0 : ease(0.012, 0.405, t) * (1 - ease(0.61, 0.99, t));
      if (value === target) return;
      target = value;
      wake();
    },
  };
}

export function connectInteraction(previews, signal) {
  let current, dismissed, hovering, transforming = false;
  let pointer, check, previous;
  document.addEventListener('pointermove', (event) => {
    pointer = event.pointerType === 'mouse' ? [event.clientX, event.clientY] : null;
  }, { capture: true, signal });
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) pointer = null;
  }, { signal });
  function dismiss() {
    current?.inspect(false);
    current = null;
    hovering = false;
  }
  function open(preview, hover = false) {
    if (transforming || preview.button.closest('[inert]')) return;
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
      clearTimeout(check);
      visibility.disconnect();
      previews.forEach((preview) => preview.suspend(true));
    },
    { once: true },
  );

  for (const preview of previews) {
    visibility.observe(preview.button);
    const { button } = preview;
    // Pointer movement and settling at a pinned stop share the same lock.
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
  return {
    dismiss() {
      clearTimeout(check);
      dismissed = null;
      dismiss();
    },
    update(index, progress) {
      clearTimeout(check);
      const moving = progress > 0 && progress < 1;
      const active = previews[index];
      if (moving || transforming || previous !== active) {
        current = dismissed = null;
        hovering = false;
        previews.forEach((preview, i) => {
          // A large scroll jump can skip an entire transition in one frame.
          if (!moving && !transforming && i !== index) preview.lock(true, 1);
          preview.lock(moving, i === index ? Math.min(progress, 1 - progress) : 1);
        });
      }
      previous = active;
      transforming = moving;
      if (moving || !active || current || !pointer || active === dismissed || signal.aborted) return;

      // Hit-test after the inert switch. Discard stale checks if a fast scroll
      // passes through an assembled stop before the browser presents it.
      const y = scrollY;
      check = setTimeout(() => {
        if (scrollY !== y || !pointer || document.hidden || current || dismissed === active) return;
        if (document.elementFromPoint(...pointer) === active.button) open(active, true);
      }, 140);
    },
  };
}
