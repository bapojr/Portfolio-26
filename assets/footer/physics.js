import Matter from './vendor/matter.js';
import { layout, place } from './tools.js';

const { Bodies, Body, Composite, Constraint, Engine, Sleeping, Vector } = Matter;
const step = 1000 / 120;
const material = {
  restitution: 0.23,
  friction: 0.66,
  frictionStatic: 0.95,
  frictionAir: 0.019,
  sleepThreshold: 24,
};
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
function limit(v, max) {
  const speed = Vector.magnitude(v);
  return speed > max ? Vector.mult(v, max / speed) : v;
}

function walls(w, h) {
  // Side walls continue above the visible field. The flight has no ceiling.
  const extra = 3200;
  const wall = { isStatic: true, friction: 0.8 };
  return [
    Bodies.rectangle(w / 2, h + 80, w + 320, 160, wall),
    Bodies.rectangle(-80, (h - extra) / 2, 160, h + extra, wall),
    Bodies.rectangle(w + 80, (h - extra) / 2, 160, h + extra, wall),
  ];
}

function blockBody({ size, tool, anchor }, { compact, width, height }, settled) {
  const x = compact || settled ? anchor : tool.x * width;
  const y = settled ? height - size / 2 : 0.76 * size + (tool.delay % 37);
  const options = { ...material, angle: settled ? 0 : tool.angle };
  if (tool.decoration) return Bodies.circle(x, y, size * 0.455, options);
  return Bodies.rectangle(x, y, size, size, {
    ...options,
    chamfer: { radius: size * 0.2, quality: 6 },
  });
}

export function createPhysics(field, blocks, settled) {
  const engine = Engine.create({ enableSleeping: true, gravity: { x: 0, y: 1.18 } });
  const world = engine.world;
  const hint = field.querySelector('.ft-hint');
  const controller = new AbortController();
  const { signal } = controller;
  let scene,
    boundary,
    grab,
    active = false,
    interacted = settled;
  let elapsed = settled ? 3000 : 0,
    frame = 0,
    previous,
    accumulated = 0;

  function drop(block) {
    block.node.toggleAttribute('data-dropped', true);
    Composite.add(world, block.body);
    if (settled) Sleeping.set(block.body, true);
  }

  function resize() {
    const old = scene;
    scene = layout(field, blocks);
    if (old && old.width === scene.width && old.height === scene.height) return;
    if (grab) release();
    if (boundary) Composite.remove(world, boundary);
    boundary = walls(scene.width, scene.height);
    Composite.add(world, boundary);
    for (const block of blocks) {
      const { node, size, body, tool } = block;
      if (node.hidden) {
        if (body) Composite.remove(world, body);
        node.removeAttribute('data-dropped');
        block.body = null;
        continue;
      }
      if (!body) {
        block.body = blockBody(block, scene, settled || elapsed > 1000);
        if (elapsed > tool.delay) drop(block);
      } else {
        const scale = size / block.previousSize;
        Body.scale(body, scale, scale);
        const margin = 0.66 * size;
        Body.setPosition(body, {
          x: clamp((body.position.x * scene.width) / old.width, margin, scene.width - margin),
          y: Math.min(scene.height - (old.height - body.position.y) * scale, scene.height - size / 2),
        });
        Sleeping.set(body, false);
      }
      block.previousSize = size;
    }
    render();
    wake();
  }

  function render() {
    for (const block of scene.shown) {
      const { position, angle } = block.body;
      place(block, position.x, position.y, angle);
    }
    if (!interacted && elapsed > 1580) {
      const { body, size } = scene.shown.find((b) => b.tool.id === 'chatgpt');
      const x = clamp(body.position.x + size * 0.29, 4, scene.width - 115);
      const y = Math.max(42, body.position.y - size * 0.64 - 27);
      hint.style.transform = `translate3d(${x}px,${y}px,0)`;
      hint.toggleAttribute('data-visible', true);
    }
  }

  function advance() {
    elapsed += step;
    for (const block of scene.shown) {
      if (elapsed >= block.tool.delay && !block.node.hasAttribute('data-dropped')) drop(block);
    }
    if (grab) {
      // Stop pulling at the wall, accounting for the grip and the rotated footprint.
      const { joint, target, body, size } = grab;
      const radius = 0.5 * size * (Math.abs(Math.sin(body.angle)) + Math.abs(Math.cos(body.angle)));
      const center = Vector.sub(target, joint.pointB);
      center.x = clamp(center.x, radius, scene.width - radius);
      center.y = clamp(center.y, radius, scene.height - radius);
      const delta = Vector.sub(Vector.add(center, joint.pointB), joint.pointA);
      joint.pointA = Vector.add(joint.pointA, limit(delta, 17));
    }
    Engine.update(engine, step);
    // Limit extreme flicks and keep even a captured pointer outside the field from
    // pulling a body through a wall. The walls handle ordinary contacts and bounce.
    for (const { body, size } of scene.shown) {
      if (body.isSleeping) continue;
      const cap = body.velocity.y < 0 ? 26 : 22;
      if (body.speed > cap) Body.setVelocity(body, limit(body.velocity, cap));
      const damping = interacted ? 0.966 : 0.87;
      Body.setAngularVelocity(body, clamp(body.angularVelocity * damping, -0.16, 0.16));
      const edge = size * 0.44;
      const { x, y } = body.position;
      const safeX = clamp(x, edge, scene.width - edge);
      const safeY = Math.min(y, scene.height - edge);
      if (x !== safeX || y !== safeY) Body.setPosition(body, { x: safeX, y: safeY });
    }
  }

  // A fixed timestep makes the same collision work on 60 Hz and high-refresh displays.
  function tick(now) {
    frame = 0;
    accumulated += Math.min(50, now - previous);
    previous = now;
    while (accumulated >= step) {
      advance();
      accumulated -= step;
    }
    render();
    if (grab || elapsed < 1650 || scene.shown.some((b) => !b.body.isSleeping)) {
      frame = requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (!active || frame) return;
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function point(e) {
    const r = field.getBoundingClientRect();
    return { x: clamp(e.clientX - r.left, 0, r.width), y: e.clientY - r.top };
  }

  function pick(e) {
    const block = scene.shown.find((b) => b.node.contains(e.target));
    if (!active || grab || !block?.node.hasAttribute('data-dropped') || e.button !== 0 || !e.isPrimary)
      return;
    e.preventDefault();
    const { node, body } = block;
    const target = point(e);
    // Matter rotates this offset with the body, preserving the original grip.
    const joint = Constraint.create({
      pointA: target,
      bodyB: body,
      pointB: Vector.sub(target, body.position),
      length: 0.01,
      stiffness: 0.18,
      damping: 0.22,
    });
    grab = {
      node,
      body,
      size: block.size,
      joint,
      target,
      id: e.pointerId,
      time: e.timeStamp,
      velocity: { x: 0, y: 0 },
    };
    node.setPointerCapture(e.pointerId);
    node.toggleAttribute('data-grabbed', true);
    hint.removeAttribute('data-visible');
    interacted = true;
    Sleeping.set(body, false);
    Composite.add(world, joint);
    wake();
  }

  function move(e) {
    if (!grab || grab.id !== e.pointerId) return;
    const next = point(e);
    const dt = Math.max(5, e.timeStamp - grab.time);
    const v = Vector.mult(Vector.sub(next, grab.target), 1000 / 60 / dt);
    grab.velocity = Vector.add(Vector.mult(grab.velocity, 0.35), Vector.mult(v, 0.65));
    Sleeping.set(grab.body, false);
    grab.target = next;
    grab.time = e.timeStamp;
  }

  function release(e) {
    if (!grab || (e && grab.id !== e.pointerId)) return;
    const { node, body, joint, velocity, id, time } = grab;
    grab = null;
    Composite.remove(world, joint);
    node.removeAttribute('data-grabbed');
    if (node.hasPointerCapture(id)) node.releasePointerCapture(id);
    if (e?.type === 'pointerup' && e.timeStamp - time < 80) {
      // Measure the fling beyond the grip bounds too. Keep casual tosses short.
      const launch = Vector.add(Vector.mult(body.velocity, 0.4), Vector.mult(velocity, 0.6));
      const boost = clamp((-velocity.y - 12) / 18, 0, 1);
      launch.y += boost * (velocity.y - launch.y);
      Body.setVelocity(body, limit(launch, 18 + 8 * boost));
    }
    Sleeping.set(body, false);
    wake();
  }

  function setActive(value) {
    if (active === value) return;
    active = value;
    if (active) wake();
    else {
      release();
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  field.addEventListener('pointerdown', pick, { signal });
  field.addEventListener('pointermove', move, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    field.addEventListener(type, release, { signal });
  }
  resize();
  return {
    resize,
    setActive,
    dispose() {
      setActive(false);
      controller.abort();
      Composite.clear(world, false);
      Engine.clear(engine);
      hint.removeAttribute('data-visible');
      for (const block of blocks) {
        block.body = null;
        block.node.removeAttribute('data-dropped');
      }
    },
  };
}
