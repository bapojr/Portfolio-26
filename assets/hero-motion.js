import { nextComment } from './hero-comments.js';
import { createCollaborators } from './collaborators.js';
import { clamp, grabPoint } from './hero-geometry.js';

const smooth = (t) => t * t * (3 - 2 * t);
const phase = (ms, start, duration) => smooth(clamp((ms - start) / duration, 0, 1));
const names = {
  'hero-name': 'Name',
  designation: 'Designation',
  introduction: 'Introduction',
  portrait: 'Portrait',
};
const pause = (duration) => ({ duration });
const step = (duration, paint) => ({ duration, paint });
const changedText = (l) => l.text && l.text.textContent !== l.original;
const moved = (l) => Math.hypot(l.offset.x, l.offset.y) > 0.1;

// One clock and one ordered set. Each generator reads live layer geometry when
// it takes control. Cancelling a run discards its remaining steps, not the edits.
export function createHeroMotion(workspace, selection, originals, restore, move, busy) {
  const actor = createCollaborators(workspace);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const title = originals.find((l) => l.id === 'hero-name');
  const portrait = originals.find((l) => l.id === 'portrait');
  const role = originals.find((l) => l.id === 'designation');
  const intro = originals.find((l) => l.id === 'introduction');
  const queue = new Set();
  const counts = { stroke: 0, stamp: 0 };
  let pending,
    frame,
    current,
    opening = false,
    comment,
    cooldown = 0;
  const caret = document.createElement('i');
  caret.className = 'hero-caret';
  caret.setAttribute('aria-hidden', 'true');

  function changed(l) {
    if (!originals.includes(l)) return;
    if (moved(l) || changedText(l)) queue.add(l);
    else queue.delete(l);
  }

  function stop(keepSelection = false) {
    clearTimeout(pending);
    if (!current) return;
    cancelAnimationFrame(frame);
    current.return();
    current = null;
    workspace.removeAttribute('data-hero-action');
    workspace.removeAttribute('data-grabbing-layer');
    actor.show(false);
    if (['opening', 'designer'].includes(selection.source)) {
      selection.select(keepSelection ? selection.selected?.id : null, 'canvas');
    }
  }

  function play(sequence) {
    current = sequence;
    workspace.setAttribute('data-hero-action', '');
    actor.show(true);
    let stage, start;
    function draw(now) {
      try {
        if (!stage) {
          stage = sequence.next().value;
          if (!stage) {
            stop();
            return;
          }
          start = now;
        }
        const elapsed = clamp(now - start, 0, stage.duration);
        stage.paint?.(elapsed / stage.duration, elapsed);
        if (elapsed >= stage.duration) stage = null;
        frame = requestAnimationFrame(draw);
      } catch (error) {
        stop();
        console.error(error);
      }
    }
    draw(performance.now());
  }

  function travel([x, y], duration) {
    const [a, b] = actor.position();
    const distance = Math.hypot(x - a, y - b);
    return step(duration ?? clamp(550 + distance * 0.38, 600, 1000), (p) => {
      const t = smooth(p);
      actor.place(a + (x - a) * t, b + (y - b) * t - Math.min(24, distance * 0.07) * Math.sin(t * Math.PI));
    });
  }
  function exit() {
    const [x, y] = actor.position();
    return travel([x < innerWidth / 2 ? -32 : innerWidth + 36, clamp(y + 56, 60, innerHeight - 40)], 700);
  }

  // Separate keystrokes, including a small pause between first and last name.
  const beats = [0, 115, 235, 336, 468, 582, 698, 805, 1030, 1136, 1262, 1360, 1500, 1592, 1708, 1836, 1960];
  function* openingSequence() {
    const text = title.text,
      image = portrait.element;
    opening = true;
    workspace.setAttribute('data-opening', '');
    workspace.setAttribute('data-typing', '');
    text.setAttribute('aria-label', title.original);
    text.textContent = '';
    const start = title.element.getBoundingClientRect();
    const target = [start.left + 12, start.top + start.height * 0.79];
    actor.place(Math.min(innerWidth - 50, target[0] + 175), target[1] - 95);
    try {
      yield travel(target, 690);
      yield step(1960, (_, ms) => {
        const n = beats.filter((t) => t <= ms).length;
        if (text.textContent.length !== n) text.textContent = title.original.slice(0, n);
      });
      yield pause(180);
      workspace.removeAttribute('data-typing');
      selection.select(title.id, 'opening');
      const box = image.getBoundingClientRect();
      const x = box.left + box.width * 0.3,
        y = box.top + box.height * 0.65;
      const dx = -Math.min(180, Math.max(60, x - 32)),
        dy = 28;
      const approach = travel([x + dx, y + dy], 820);
      yield step(1180, (_, ms) => {
        const label = phase(ms, 90, 370),
          body = phase(ms, 440, 720);
        role.element.style.opacity = label;
        role.element.style.scale = 0.96 + 0.04 * label;
        intro.element.style.opacity = body;
        intro.element.style.translate = `0 ${10 * (1 - body)}px`;
        approach.paint(clamp((ms - 350) / 820, 0, 1));
      });
      workspace.setAttribute('data-grabbing-layer', '');
      yield step(870, (p, ms) => {
        const left = dx * (1 - smooth(p)),
          top = dy * (1 - smooth(p)) - 13 * Math.sin(p * Math.PI);
        image.style.translate = `${left}px ${top}px`;
        image.style.opacity = phase(ms, 0, 260);
        actor.place(x + left, y + top);
      });
      workspace.removeAttribute('data-grabbing-layer');
      yield pause(145);
      const message = nextComment(
        'opening',
        image.querySelector('img').getAttribute('src').endsWith('hero-portrait.svg'),
      );
      yield* respond(message);
      yield exit();
    } finally {
      opening = false;
      text.textContent = title.original;
      text.removeAttribute('aria-label');
      workspace.removeAttribute('data-opening');
      workspace.removeAttribute('data-typing');
      for (const el of [image, intro.element, role.element])
        for (const key of ['scale', 'translate', 'opacity']) el.style.removeProperty(key);
      selection.refresh();
    }
  }

  function* retype(layer) {
    const { text, element, original } = layer;
    const paragraph = layer === intro;
    element.setAttribute('data-correcting', '');
    try {
      yield pause(390);
      element.removeAttribute('data-correcting');
      element.setAttribute('data-retyping', '');
      text.style.removeProperty('font-size');
      const stops = paragraph
        ? [...original.matchAll(/(?:\S+\s*){1,3}/g)].map((m) => m.index + m[0].length)
        : Array.from(original, (_, i) => i + 1);
      const duration = paragraph ? 1840 : layer === title ? 1680 : 1200;
      const range = document.createRange();
      element.append(caret);
      let count = 0;
      yield step(duration, (p) => {
        const index =
          layer === title
            ? beats.filter((t) => t <= p * 1960).length
            : 1 + Math.floor(p * (stops.length - 1));
        const n = stops[index - 1];
        if (count === n) return;
        count = n;
        text.textContent = original.slice(0, n);
        // The invisible remainder participates in balanced line breaking.
        if (paragraph) text.dataset.tail = original.slice(n);
        // A collapsed range after the text node can report the document origin.
        // Measure the last visible glyph so the caret also follows wrapped lines.
        const end = text.textContent.trimEnd().length;
        range.setStart(text.firstChild, end - 1);
        range.setEnd(text.firstChild, end);
        const r = range.getBoundingClientRect(),
          base = element.getBoundingClientRect();
        Object.assign(caret.style, {
          left: r.right - base.left + 1 + 'px',
          top: r.top - base.top + r.height * 0.12 + 'px',
          height: r.height * 0.76 + 'px',
        });
        selection.refresh();
      });
    } finally {
      caret.remove();
      element.removeAttribute('data-correcting');
      element.removeAttribute('data-retyping');
      text.removeAttribute('data-tail');
      if (!changedText(layer)) element.removeAttribute('data-altered');
    }
  }

  // The existing interruptible clock owns the dots, typing, hold and collapse.
  // There are no outstanding keystrokes to fire after visitor input.
  function* respond(message) {
    actor.begin(message);
    yield pause(240);
    yield pause(opening ? 520 : 360);
    if (selection.source === 'opening') selection.select(null);
    const times = [0];
    for (const char of message.slice(0, -1)) {
      const delay = /[.,!?]/.test(char) ? 140 : 40 + Math.random() * 27;
      times.push(times.at(-1) + delay);
    }
    let count = 0;
    yield step(times.at(-1), (_, ms) => {
      while (count < times.length && ms >= times[count]) count++;
      actor.type(message.slice(0, count));
    });
    yield pause(clamp(1200 + message.length * 21, 1500, 2150));
    actor.collapse();
    yield pause(250);
  }

  function* repair() {
    const reaction = comment;
    comment = null;
    // Resume from the last pointer location, even when an earlier run was interrupted.
    if (actor.position().every((value) => value === 0)) actor.place(innerWidth + 20, innerHeight * 0.44);
    if (!queue.size && reaction) {
      yield travel([innerWidth * 0.65, innerHeight * 0.64]);
      yield pause(300);
      yield* respond(nextComment(reaction));
    }
    let response;
    while (queue.size) {
      const layer = queue.values().next().value;
      changed(layer);
      if (!queue.has(layer)) continue;
      if (response) yield pause(460);
      const bounds = layer.overlay.getBoundingClientRect();
      const outside =
        bounds.left < 0 || bounds.top < 0 || bounds.right > innerWidth || bounds.bottom > innerHeight;
      response = changedText(layer)
        ? 'edit' + names[layer.id]
        : outside
          ? 'offscreen'
          : 'move' + names[layer.id];
      const [x, y] = grabPoint(workspace, layer);
      yield travel([x, y]);
      selection.select(layer.id, 'designer');
      try {
        yield pause(325);
        if (moved(layer)) {
          const { x: dx, y: dy } = layer.offset;
          layer.element.setAttribute('data-grabbed', '');
          workspace.setAttribute('data-grabbing-layer', '');
          yield step(clamp(790 + Math.hypot(dx, dy) * 0.49, 830, 1200), (p) => {
            const t = smooth(p);
            move(layer, dx * (1 - t), dy * (1 - t));
            actor.place(x - dx * t, y - dy * t);
            selection.refresh();
          });
          layer.element.removeAttribute('data-grabbed');
          workspace.removeAttribute('data-grabbing-layer');
          if (changedText(layer)) yield pause(155);
        }
        if (changedText(layer)) {
          // Park the label at the edge while the insertion caret follows the copy.
          const b = layer.element.getBoundingClientRect();
          const fullHeight =
            layer === intro
              ? workspace.querySelector('.hero--reference .hero__introduction').offsetHeight
              : 0;
          yield travel([b.left + 14, Math.max(b.bottom, b.top + fullHeight) + 2], 620);
          yield* retype(layer);
        }
        restore(layer);
      } finally {
        layer.element.removeAttribute('data-grabbed');
        changed(layer);
      }
    }
    // One reply after the last repair keeps multi-layer edits moving.
    if (response) {
      yield pause(330);
      yield* respond(nextComment(response));
    }
    yield exit();
  }

  function ready() {
    const r = workspace.getBoundingClientRect();
    return (
      !document.hidden &&
      r.bottom >= Math.min(innerHeight, r.height) * 0.82 &&
      !busy() &&
      !workspace.hasAttribute('data-comment')
    );
  }
  function schedule() {
    clearTimeout(pending);
    if (current || (!queue.size && !comment) || !ready()) return;
    pending = setTimeout(() => {
      if (!ready() || current) return;
      if (selection.tool !== 'select') return;
      if (reduced.matches) {
        for (const l of queue) restore(l);
        queue.clear();
        comment = null;
      } else play(repair());
    }, 1650);
  }
  function resolve() {
    stop();
    queue.clear();
    comment = null;
    counts.stroke = counts.stamp = 0;
    originals.forEach(restore);
  }
  workspace.addEventListener(
    'artwork',
    (e) => {
      const kind = e.detail;
      if (++counts[kind] < (kind === 'stroke' ? 10 : 6) || performance.now() < cooldown) return;
      comment = kind === 'stroke' ? 'drawing' : 'stamps';
      counts[kind] = 0;
      cooldown = performance.now() + 12000;
    },
    true,
  );
  function suspend() {
    stop();
    schedule();
  }
  workspace.addEventListener('portrait-comment-change', suspend);
  window.addEventListener('wheel', suspend, { passive: true });
  window.addEventListener('scroll', suspend, { passive: true });
  window.addEventListener('pagehide', () => stop());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) schedule();
  });
  document.addEventListener('visibilitychange', suspend);
  const width = innerWidth,
    height = innerHeight;
  window.addEventListener('resize', () => {
    if (!opening || innerWidth !== width || innerHeight !== height) suspend();
  });
  reduced.addEventListener('change', resolve);
  const html = document.documentElement;
  if (html.hasAttribute('data-hero-boot') && !reduced.matches && !location.hash && !scrollY)
    play(openingSequence());
  html.removeAttribute('data-hero-boot');
  return { interrupt: stop, schedule, resolve, changed };
}
