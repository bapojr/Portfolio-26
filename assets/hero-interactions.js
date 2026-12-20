import { createHeroMotion } from './hero-motion.js';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const limits = { 'hero-name': 36, designation: 32, introduction: 220 };

export function connectHero(workspace, selection, toolbar) {
  const surface = workspace.querySelector('.canvas-surface');
  const originals = selection.layers;
  for (const layer of originals) layer.original = layer.text?.textContent;
  let editing,
    drag,
    held = new Set();
  const guides = ['x', 'y'].map((axis) => {
    const line = document.createElement('div');
    line.dataset.align = axis;
    line.hidden = true;
    surface.append(line);
    return line;
  });

  function move(layer, x, y) {
    layer.offset = { x, y };
    layer.element.style.translate = x || y ? `${x}px ${y}px` : '';
  }
  function restore(layer) {
    if (editing?.layer === layer || drag?.layer === layer) return;
    move(layer, 0, 0);
    if (layer.text) {
      layer.text.textContent = layer.original;
      layer.text.style.removeProperty('font-size');
      layer.element.removeAttribute('data-altered');
    }
    selection.refresh();
  }
  const motion = createHeroMotion(workspace, selection, originals, restore, move);
  function schedule() {
    if (!held.size && !editing && !drag) motion.schedule();
  }
  function constrain(layer, x, y, guide = false) {
    const r = layer.overlay.getBoundingClientRect(),
      area = surface.getBoundingClientRect();
    const left = r.left - area.left - layer.offset.x,
      top = r.top - area.top - layer.offset.y;
    const dx = clamp(x, 8 - left, area.width - r.width - 8 - left);
    const dy = clamp(y, 30 - top, area.height - r.height - 32 - top);
    if (guide) {
      guides[0].hidden = Math.abs(left + dx + (r.width - area.width) / 2) > 5;
      guides[1].hidden = Math.abs(top + dy + (r.height - area.height) / 2) > 5;
    }
    move(layer, dx, dy);
    selection.refresh();
  }
  function fit(layer) {
    const { text, element } = layer;
    const altered = text.textContent !== layer.original;
    element.toggleAttribute('data-altered', altered);
    text.style.removeProperty('font-size');
    if (altered && layer.id !== 'introduction') {
      const available = surface.clientWidth - 39;
      if (text.scrollWidth > available)
        text.style.fontSize =
          (parseFloat(getComputedStyle(text).fontSize) * available) / text.scrollWidth + 'px';
    }
    constrain(layer, layer.offset.x, layer.offset.y);
  }
  function finish(cancel = false) {
    if (!editing) return;
    const { layer, before } = editing;
    editing = null;
    const { text, element } = layer;
    const value = cancel ? before : text.innerText.trim();
    text.removeAttribute('contenteditable');
    element.removeAttribute('data-editing');
    text.textContent = value || before;
    fit(layer);
    schedule();
  }
  function begin(layer) {
    if (!layer?.text || editing || selection.tool !== 'select') return;
    motion.interrupt();
    const { text, element } = layer;
    editing = { layer, before: text.textContent };
    selection.select(layer.id, 'edit');
    element.setAttribute('data-editing', '');
    text.setAttribute('contenteditable', 'plaintext-only');
    text.spellcheck = false;
    text.focus({ preventScroll: true });
    window.getSelection().selectAllChildren(text);
  }

  for (const layer of originals) {
    const { text, id } = layer;
    if (!text) continue;
    const single = id !== 'introduction';
    const limit = limits[id];
    text.addEventListener('blur', () => {
      if (editing?.layer === layer) finish();
    });
    text.addEventListener('keydown', (e) => {
      if (!editing || e.isComposing) return;
      e.stopPropagation();
      if (e.key === 'Escape' || (single && e.key === 'Enter')) {
        e.preventDefault();
        finish(e.key === 'Escape');
        layer.control.focus({ preventScroll: true });
      }
    });
    const remaining = () => limit - text.innerText.length + window.getSelection().toString().length;
    text.addEventListener('beforeinput', (e) => {
      if (e.isComposing) return;
      if (
        (single && ['insertParagraph', 'insertLineBreak'].includes(e.inputType)) ||
        (e.inputType.startsWith('insert') && (e.data?.length ?? 1) > remaining())
      )
        e.preventDefault();
    });
    text.addEventListener('paste', (e) => {
      e.preventDefault();
      const value = e.clipboardData
        .getData('text/plain')
        .replace(/\s+/g, ' ')
        .slice(0, Math.max(0, remaining()));
      // Keep paste in the native editing undo stack.
      if (value) document.execCommand('insertText', false, value);
    });
    text.addEventListener('drop', (e) => e.preventDefault());
    function change(e) {
      if (e.isComposing) return;
      if (text.innerText.length > limit || text.innerText.split('\n').length > 4) {
        text.textContent = text.innerText.slice(0, limit).split('\n').slice(0, 4).join(' ');
        window.getSelection().collapse(text, text.childNodes.length);
      }
      fit(layer);
    }
    text.addEventListener('input', change);
    text.addEventListener('compositionend', change);
  }
  surface.addEventListener('dblclick', (e) => begin(selection.at(e.target)));
  surface.addEventListener('edit-layer', (e) => begin(selection.at(e.target)));
  function history(layer, from) {
    if (layer.original !== undefined || layer.id === 'portrait') return;
    const to = layer.offset;
    const place = (p) => constrain(layer, p.x, p.y);
    toolbar.record(
      () => place(from),
      () => place(to),
    );
  }
  surface.addEventListener('keydown', (e) => {
    if (!e.target.matches('.canvas-layer__control') || selection.tool !== 'select') return;
    const layer = selection.at(e.target);
    if (e.key === 'Enter' && layer.text) {
      e.preventDefault();
      begin(layer);
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      selection.select(layer.id, 'keyboard');
      const step = e.shiftKey ? 10 : 1;
      const from = layer.offset;
      constrain(
        layer,
        from.x + step * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
        from.y + step * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp')),
      );
      history(layer, from);
    }
  });

  surface.addEventListener('pointerdown', (e) => {
    const layer = selection.at(e.target);
    if (!layer || selection.tool !== 'select' || drag || e.button !== 0 || !e.isPrimary || editing) return;
    // First touch selects without consuming vertical swipes. A selected layer
    // opts in to dragging on the next gesture via touch-action.
    if (e.pointerType === 'touch' && layer.id !== selection.selected?.id) return;
    drag = { layer, from: layer.offset, x: e.clientX, y: e.clientY, id: e.pointerId, moving: false };
    layer.element.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { layer, from } = drag;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 8 : 4)) return;
      drag.moving = true;
      selection.select(layer.id, 'drag');
      layer.element.setAttribute('data-dragging', '');
    }
    constrain(layer, from.x + dx, from.y + dy, true);
  });
  function end(e) {
    if (!drag || (e && drag.id !== e.pointerId)) return;
    const { layer, moving, from, id } = drag;
    drag = null;
    if (layer.element.hasPointerCapture(id)) layer.element.releasePointerCapture(id);
    layer.element.removeAttribute('data-dragging');
    guides.forEach((el) => (el.hidden = true));
    if (moving) history(layer, from);
    schedule();
  }
  surface.addEventListener('lostpointercapture', end);
  workspace.addEventListener(
    'pointerdown',
    (e) => {
      held.add(e.pointerId);
      motion.interrupt(Boolean(selection.at(e.target)));
      if (editing && !editing.layer.text.contains(e.target)) finish();
    },
    true,
  );
  for (const event of ['pointerup', 'pointercancel'])
    window.addEventListener(event, (e) => {
      if (!held.delete(e.pointerId)) return;
      end(e);
      schedule();
    });
  document.addEventListener(
    'keydown',
    () => {
      motion.interrupt();
      schedule();
    },
    true,
  );
  surface.addEventListener('reset-canvas', () => {
    finish(true);
    end();
    held.clear();
    motion.resolve();
    selection.select(null);
    selection.hover(null, 'canvas');
  });
  window.addEventListener('blur', () => {
    held.clear();
    end();
    schedule();
  });
  return () => {
    for (const layer of selection.layers) {
      const { x, y } = layer.offset;
      if (layer.text && layer.element.hasAttribute('data-altered')) fit(layer);
      else if (x || y || layer.element.classList.contains('visitor-object')) constrain(layer, x, y);
    }
  };
}
