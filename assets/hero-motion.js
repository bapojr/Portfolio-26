import { nextComment } from './hero-comments.js';
import { createCollaborators } from './collaborators.js';

const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => t * t * (3 - 2 * t);
const glide = (t) => 1 - (1 - t) ** 3;
const mix = (a, b, t) => a + (b - a) * t;
const names = {
  'hero-name': 'Name',
  designation: 'Designation',
  introduction: 'Introduction',
  portrait: 'Portrait',
};

// One interruptible clock for opening, repairs and optional reactions.
export function createHeroMotion(workspace, selection, originals, restore, move) {
  const actor = createCollaborators(workspace);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const title = originals[0],
    portrait = originals.find((l) => l.id === 'portrait');
  const placeholder = portrait.element.querySelector('img').getAttribute('src').endsWith('hero-portrait.svg');
  let frame,
    cleanup,
    dismissal,
    pending,
    opening = false,
    visible = true;
  let comment,
    cooldown = 0;
  const counts = { stroke: 0, stamp: 0 };

  function animate(paint, finish) {
    cleanup = finish;
    const start = performance.now();
    function draw(now) {
      try {
        if (paint(now - start)) {
          frame = requestAnimationFrame(draw);
          return;
        }
      } catch (error) {
        console.error(error);
      }
      stop();
    }
    draw(start);
  }
  function stop() {
    cancelAnimationFrame(frame);
    if (cleanup) {
      const done = cleanup;
      cleanup = null;
      done();
      actor.show(false);
    }
  }
  function point(layer) {
    const b = layer.overlay.getBoundingClientRect();
    return [
      Math.min(innerWidth - 22, Math.max(12, b.left + b.width * 0.65)),
      Math.min(innerHeight - 22, Math.max(12, b.top + b.height * 0.62)),
    ];
  }
  function travel(from, to, t) {
    actor.place(mix(from[0], to[0], t), mix(from[1], to[1], t) - Math.sin(Math.PI * t) * 24);
  }
  function enter() {
    if (reduced.matches || location.hash || scrollY > 0) return;
    try {
      if (sessionStorage.getItem('portfolio:opened')) return;
      sessionStorage.setItem('portfolio:opened', '1');
    } catch {}
    opening = true;
    const text = title.text;
    text.setAttribute('aria-label', title.original);
    const times = [
      375, 444, 519, 584, 663, 721, 812, 884, 1010, 1075, 1152, 1220, 1294, 1353, 1435, 1501, 1588,
    ];
    const start = title.element.getBoundingClientRect();
    const photo = point(portrait);
    // Leave the designation and name clear for the placement comment on phones.
    if (innerWidth <= 600) {
      const bounds = portrait.overlay.getBoundingClientRect();
      photo[0] = bounds.left + bounds.width * 0.22;
      photo[1] = bounds.top + bounds.height * 0.65;
    }
    const pickup = [innerWidth - 12, photo[1] + 85];
    const role = workspace.querySelector('.hero__role');
    const intro = workspace.querySelector('.hero__introduction');
    const image = portrait.element;
    let count = -1,
      chosen = false,
      spoken = false;
    workspace.setAttribute('data-opening', '');
    workspace.setAttribute('data-typing', '');
    actor.show(true);
    animate(
      (ms) => {
        const phase = (a, b) => clamp((ms - a) / (b - a));
        const letters = times.filter((t) => t <= ms).length;
        if (letters !== count) {
          text.textContent = title.original.slice(0, letters);
          count = letters;
        }
        if (ms < 1660) {
          travel(
            [start.x + 145, start.y - 93],
            [start.x + 13, start.y + start.height * 0.72],
            glide(phase(0, 380)),
          );
        } else if (!chosen) {
          chosen = true;
          workspace.removeAttribute('data-typing');
          selection.select(title.id, 'opening');
          dismissal = setTimeout(() => selection.select(null), 3000);
        }
        const a = glide(phase(1660, 2070)),
          b = glide(phase(1800, 2380));
        role.style.opacity = a;
        role.style.scale = 0.95 + 0.05 * a;
        intro.style.opacity = b;
        intro.style.translate = `0 ${12 * (1 - b)}px`;
        if (ms >= 1660 && ms < 2290)
          travel([start.x + 13, start.y + start.height * 0.72], pickup, smooth(phase(1660, 2290)));
        if (ms >= 2290) {
          const p = glide(phase(2290, 3070));
          const adjustment = 6 * Math.sin(Math.PI * phase(2830, 3180));
          const dx = (pickup[0] - photo[0]) * (1 - p) - adjustment;
          const dy = (pickup[1] - photo[1]) * (1 - p) - 24 * Math.sin(Math.PI * p);
          image.style.translate = `${dx}px ${dy}px`;
          image.style.opacity = phase(2290, 2470);
          image.style.scale = 1 + 0.05 * (1 - p);
          actor.place(photo[0] + dx, photo[1] + dy);
        }
        if (ms >= 3190 && !spoken) {
          spoken = true;
          actor.say(nextComment('opening', placeholder));
        }
        if (ms > 4610 && spoken) actor.say();
        if (ms > 4610) travel(photo, [innerWidth + 12, photo[1] + 60], smooth(phase(4610, 5050)));
        return ms < 5050;
      },
      () => {
        opening = false;
        text.textContent = title.original;
        text.removeAttribute('aria-label');
        workspace.removeAttribute('data-opening');
        workspace.removeAttribute('data-typing');
        for (const el of [image, intro, role])
          for (const key of ['scale', 'translate', 'opacity']) el.style.removeProperty(key);
        selection.refresh();
      },
    );
  }

  function modified(layer) {
    return layer.offset.x || layer.offset.y || (layer.text && layer.text.textContent !== layer.original);
  }
  function interrupt(keepSelection = false) {
    clearTimeout(pending);
    clearTimeout(dismissal);
    stop();
    if (selection.source === 'opening') {
      if (keepSelection) selection.select(title.id, 'canvas');
      else selection.select(null);
    }
  }
  function correct() {
    const dirty = originals.filter(modified);
    if (!dirty.length && !comment) return;
    if (reduced.matches) {
      dirty.forEach(restore);
      comment = null;
      return;
    }
    const primary = dirty[0];
    const changed = primary?.text && primary.text.textContent !== primary.original;
    const kind = primary ? (changed ? 'edit' : 'move') + names[primary.id] : comment;
    comment = null;
    const target = primary ? point(primary) : [innerWidth * 0.68, innerHeight * 0.68];
    const outside = [innerWidth + 18, Math.max(120, target[1] - 86)];
    const offsets = dirty.map((layer) => layer.offset);
    const texts = dirty.filter((l) => l.text && l.original !== l.text.textContent);
    let spoken = false,
      settled = false;
    actor.show(true);
    animate(
      (ms) => {
        if (ms < 480) travel(outside, target, smooth(clamp(ms / 480)));
        else {
          if (!spoken && ms <= 2160) {
            spoken = true;
            actor.say(nextComment(kind));
            texts.forEach((l) => l.element.setAttribute('data-correcting', ''));
          }
          if (ms >= 1470 && !settled) {
            settled = true;
            dirty.forEach(restore);
          } else if (ms > 820 && !settled && dirty.length) {
            const p = clamp((ms - 820) / 630);
            const remaining = p === 1 ? 0 : 1 - smooth(p) - 0.012 * Math.sin(Math.PI * p);
            dirty.forEach((layer, i) => move(layer, offsets[i].x * remaining, offsets[i].y * remaining));
            if (ms > 950)
              texts.forEach((l) => {
                l.element.removeAttribute('data-correcting');
                l.text.style.removeProperty('font-size');
                const n = Math.ceil(l.original.length * clamp((ms - 950) / 520));
                l.text.textContent = l.id === 'introduction' ? l.original : l.original.slice(0, n);
              });
            selection.refresh();
          }
          const grab = primary ? point(primary) : target;
          if (ms > 2160 && spoken) {
            actor.say();
            spoken = false;
          }
          travel(grab, outside, smooth(clamp((ms - 2160) / 460)));
        }
        return ms < 2620;
      },
      () => {
        for (const l of texts) {
          l.element.removeAttribute('data-correcting');
        }
        if (!settled) for (const layer of dirty) if (!modified(layer)) restore(layer);
      },
    );
  }
  function schedule() {
    clearTimeout(pending);
    if (visible && !opening && (originals.some(modified) || comment)) pending = setTimeout(correct, 1500);
  }
  function resolve() {
    interrupt();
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
  // Mobile browsers can fire a resize when applying the initial viewport meta tag.
  const openingWidth = innerWidth,
    openingHeight = innerHeight;
  function visibility() {
    const onscreen = !document.hidden && workspace.getBoundingClientRect().bottom > 0;
    if (visible === onscreen) return;
    visible = onscreen;
    if (!visible) {
      interrupt();
      comment = null;
      originals.filter(modified).forEach(restore);
    }
  }
  window.addEventListener(
    'wheel',
    () => {
      if (opening) interrupt();
    },
    { passive: true },
  );
  window.addEventListener(
    'scroll',
    () => {
      if (opening) interrupt();
    },
    { passive: true },
  );
  new IntersectionObserver(visibility).observe(workspace);
  window.addEventListener('resize', () => {
    if (opening && (innerWidth !== openingWidth || innerHeight !== openingHeight)) interrupt();
  });
  document.addEventListener('visibilitychange', visibility);
  reduced.addEventListener('change', resolve);
  enter();
  return { interrupt, schedule, resolve };
}
