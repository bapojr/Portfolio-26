const clip = (n) => Math.min(1, Math.max(0, n)),
  smooth = (x) => ((x = clip(x)), x * x * (3 - 2 * x));
const mix = (a, b, f) => a + (b - a) * f;
export const ease = (a, b, v) => smooth((v - a) / (b - a));

// Artboard coordinates stay in the original 1440 × 900 space.
export function mountArtwork(world, makePainter) {
  const node = (id) => world.querySelector(`[data-f="${id}"], [data-i="${id}"]`);
  const flight = (element) => {
    element.classList.add('plane');
    world.append(element);
    return element;
  };
  return makePainter(world, node, flight);
}

export function makeDetector(world, node, flight) {
  const base = flight(node(1048)),
    sheet = flight(document.createElement('div'));
  sheet.classList.add('sheet');
  const paperA = node(908).firstElementChild.firstElementChild,
    paperB = node(1275);
  sheet.append(paperB, paperA);
  const drawer = flight(node(1350)),
    score = flight(node(970)),
    chart = flight(node(978)),
    fly = flight(node(1460));
  const inspection = node(898);
  inspection.classList.add('inspect');
  inspection.style.position = 'absolute';
  inspection.style.inset = '0';
  world.append(inspection);
  const editor = node(1530),
    focus = node(1755),
    tip = node(1770),
    cursor = node(1772),
    matchRow = node(1774);
  node(868).remove();
  node(883).remove();

  function pose(el, x, y, z, r, s = 1, spin = -11) {
    el.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,' +
      z +
      'px) rotateX(' +
      27 * r +
      'deg) rotateY(' +
      -17 * r +
      'deg) rotateZ(' +
      spin * r +
      'deg) scale(' +
      s +
      ')';
  }
  function paint(depth, look) {
    const d = depth,
      l = look,
      fade = 1 - ease(0.38, 0.57, l),
      lift = ease(0, 0.8, d),
      f = ease(0.25, 0.88, d);
    const paperScale = mix(1, 690 / 838, d),
      w = 838 * paperScale,
      h = mix(1086, 624, d);
    sheet.style.width = w + 'px';
    sheet.style.height = h + 'px';
    paperA.style.transform = 'translateY(' + 54 * d + 'px) scale(' + paperScale + ')';
    paperB.style.transform = 'translateY(' + (54 * d - (54 * w) / 690) + 'px) scale(' + w / 690 + ')';
    paperA.style.opacity = 1;
    sheet.style.opacity = fade;
    paperB.style.opacity = ease(0.63, 0.94, d);
    pose(sheet, mix(108, 111, d) - 26 * Math.sin(Math.PI * d), mix(107.83, 108, d) + l * 22, 45 * d, d, 1);
    sheet.style.transform += ' rotateZ(' + -3.7 * (1 - d) + 'deg)';
    base.style.opacity = lift * fade;
    pose(base, 145, 120, -180 + 100 * d, d, 0.92 + 0.08 * d);
    drawer.style.opacity = ease(0.0, 0.37, d) * fade;
    pose(drawer, mix(872, 809, d), mix(53, 79, d), 92 * d, d, 0.88 + 0.12 * d);
    score.style.opacity = fade;
    score.style.transformOrigin = '0 0';
    score.style.transform =
      'translate3d(' +
      mix(824, 1019.5, d) +
      'px,' +
      (mix(67, 452, d) + 40 * l) +
      'px,' +
      92 * d +
      'px) rotateX(' +
      27 * d +
      'deg) rotateY(' +
      -17 * d +
      'deg) rotateZ(' +
      -11 * d +
      'deg) translate(' +
      -195.6 * d +
      'px,' +
      -313.65 * d +
      'px) scale(' +
      (1 - 0.25 * d) +
      ')';
    score.style.clipPath = d <= 0.67 ? 'none' : 'inset(0 0 ' + 100 * ease(0.67, 0.94, d) + '% 0 round 16px)';
    const k = ease(0.53, 0.97, d),
      cx = mix(1083.86, 977.5, d) + Math.sin(Math.PI * d) * 50,
      cy = mix(590.75, 555.5, d) + 40 * l;
    pose(chart, cx - 259.86, cy - 243.35, 163 * d, d, mix(1, 453 / 519.72, d));
    chart.style.opacity = fade;
    pose(fly, cx - 226.5, cy - 212.5, 163 * d, d, mix(519.72 / 453, 1, d));
    fly.style.opacity = k * fade;
    const e = ease(0.05, 0.41, l),
      a = ease(0.17, 0.67, l),
      b = ease(0.4, 0.84, l),
      c = ease(0.58, 1, l);
    inspection.style.visibility = l <= 0.001 ? 'hidden' : 'visible';
    editor.style.opacity = e;
    editor.style.transform = 'scale(' + (1.04 - 0.04 * e) + ')';
    focus.style.transform =
      'translate(' + 70 * (1 - a) + 'px,' + 38 * (1 - a) + 'px) scale(' + (0.73 + 0.27 * a) + ')';
    focus.style.opacity = a;
    cursor.style.opacity = ease(0.08, 0.33, l);
    cursor.style.transform = 'translate(' + 270 * (1 - b) + 'px,' + 135 * (1 - b) + 'px)';
    tip.style.opacity = b;
    tip.style.transform = 'translateY(' + 15 * (1 - b) + 'px) scale(' + (0.87 + 0.13 * b) + ')';
    matchRow.style.transform =
      'translate(' + 92 * (1 - c) + 'px,' + -81 * (1 - c) + 'px) scale(' + (0.56 + 0.44 * c) + ')';
    matchRow.style.opacity = c;
  }

  return paint;
}

export function makeIllustration(world, node, flight) {
  const back = flight(node(1126)),
    poster = flight(node(1059).firstElementChild.firstElementChild),
    toolbar = flight(node(1145)),
    references = flight(node(1076)),
    brief = flight(node(1085));
  const inspectLayer = node(1211),
    editor = node(1221),
    selection = node(1288),
    exterior = node(1289),
    instruction = node(1294),
    pointer = node(1313),
    apply = node(1309);
  const original = node(1062),
    labels = node(1063),
    rings = world.querySelector('[data-plate="1044"]'),
    headerPlate = world.querySelector('[data-plate="1121"]'),
    legend = world.querySelector('[data-plate="1136"]');
  const copy = original.cloneNode(true);
  copy.removeAttribute('data-i');
  copy.classList.add('zoom-copy');
  selection.insertBefore(copy, exterior);
  world.insertBefore(editor, poster);
  node(1049).remove();
  inspectLayer.classList.add('inspectArt');
  world.append(inspectLayer);
  const show = (el, f) => {
    el.style.opacity = f;
    el.style.visibility = f < 0.0001 ? 'hidden' : 'visible';
  };
  const blend = (el, x, y, z, depth, rotation, s = 1) => {
    el.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,' +
      z +
      'px) rotateX(' +
      24 * depth +
      'deg) rotateY(' +
      -15 * depth +
      'deg) rotateZ(' +
      rotation +
      'deg) scale(' +
      s +
      ')';
  };
  return (depth, look) => {
    const d = depth,
      l = look,
      m = ease(0.01, 0.416, l),
      r = d * (1 - m),
      a = ease(0, 0.32, l),
      open = ease(0.39, 0.49, l),
      edit = ease(0.34, 0.65, l),
      press = ease(0.62, 0.8, l),
      swap = ease(0.76, 0.98, l);
    const cs = mix(1, 709 / 824, d),
      scale = mix(cs, 0.887, m);
    const cx = mix(mix(488.408, 456.5, d) - 20 * Math.sin(Math.PI * d), 405.5, m),
      cy = mix(mix(469.344, 457.307, d), 510.02 - 46 * 0.887, m);
    blend(back, 298, 141, -132 + 52 * d, r, -10 * r, 0.83 + d * 0.17);
    show(back, ease(0.01, 0.74, d) * (1 - a));
    blend(poster, cx - 412, cy - 394.343, 52.331 * r, r, mix(-4.3, -10, d) * (1 - m), scale);
    const white = ease(0.04, 0.38, l);
    poster.style.background = 'rgba(255,255,255,' + (1 - white) + ')';
    poster.style.boxShadow =
      '0 4px 12px -3px rgba(73,43,63,' +
      0.078 * (1 - white) +
      '), 0 24px 49px -5px rgba(119,51,40,' +
      0.16 * (1 - white) +
      ')';
    show(poster, 1 - ease(0.49, 0.52, l));
    for (const el of [rings, labels, headerPlate, legend]) show(el, 1 - white);
    blend(toolbar, mix(460, 538, d), mix(237, 139, d), 112.782 * r, r, -10 * r, 0.82 + 0.18 * d);
    show(toolbar, ease(0.075, 0.64, d) * (1 - ease(0, 0.18, l)));
    const refsDepth = ease(0.04, 0.98, d),
      briefDepth = ease(0.1, 1, d);
    blend(
      references,
      mix(898, 852.5, refsDepth) + 90 * a,
      mix(157, 264.77, refsDepth) - 53 * a,
      136.222 * refsDepth,
      refsDepth,
      -10 * refsDepth,
      mix(1, 430 / 485, refsDepth),
    );
    show(references, 1 - a);
    blend(
      brief,
      mix(898, 823.5, briefDepth) + 80 * a,
      mix(453, 537.5, briefDepth) + 28 * a,
      179.984 * briefDepth,
      briefDepth,
      -10 * briefDepth,
      mix(1, 478 / 485, briefDepth),
    );
    show(brief, 1 - a);
    inspectLayer.style.visibility = l <= 0.0001 ? 'hidden' : 'visible';
    const pane = ease(0.16, 0.42, l);
    show(editor, pane);
    editor.style.transform = 'scale(' + (0.94 + 0.06 * pane) + ') translateY(' + 22 * (1 - pane) + 'px)';
    selection.style.zIndex = '1';
    instruction.style.zIndex = '2';
    show(selection, open);
    show(copy, 1 - ease(0.92, 0.98, l));
    show(exterior, swap);
    selection.style.transform = 'scale(' + (1 - 0.012 * Math.sin(Math.PI * swap)) + ')';
    show(instruction, edit);
    instruction.style.transform =
      'translate3d(' +
      56 * (1 - edit) +
      'px,' +
      22 * (1 - edit) +
      'px,0) scale(' +
      (0.89 + 0.11 * edit) +
      ')';
    const move = ease(0.34, 0.79, l),
      pulse = Math.sin(Math.PI * press);
    show(pointer, ease(0.28, 0.46, l));
    pointer.style.transform =
      'translate3d(' +
      -381 * (1 - move) +
      'px,' +
      (-133 * (1 - move) + 58 * Math.sin(move * Math.PI)) +
      'px,0) scale(' +
      (1 - 0.16 * pulse) +
      ')';
    apply.style.transform = 'scale(' + (1 - 0.045 * pulse) + ')';
    apply.style.filter = 'brightness(' + (1 - 0.22 * pulse) + ')';
  };
}

export function makeReview(world) {
  const pick = (s) => world.querySelector('.' + s),
    report = pick('paper'),
    claim = pick('passage'),
    good = pick('positive'),
    bad = pick('negative'),
    paper = pick('enlarged'),
    citation = pick('reference'),
    file = pick('sourcefile'),
    excerpt = pick('excerpt'),
    cursor = pick('hand'),
    yes = pick('yes'),
    no = pick('no'),
    gap = pick('missing');
  const small = Array.from(world.querySelectorAll('.compact')),
    big = Array.from(world.querySelectorAll('.expandedtext')),
    marks = Array.from(world.querySelectorAll('.swipe'));
  const pos = (x, y, z = 0) => 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
  const pose = (el, x, y, z, depth, angle, scale) => {
    el.style.transform =
      pos(x, y, z) +
      ' rotateX(' +
      23 * depth +
      'deg) rotateY(' +
      -19 * depth +
      'deg) rotateZ(' +
      angle +
      'deg) scale(' +
      scale +
      ') translate(-50%,-50%)';
  };
  const fade = (el, v) => {
    el.style.opacity = v;
    el.style.visibility = v <= 0.0001 ? 'hidden' : 'visible';
  };
  const dim = (el, w, h) => {
    el.style.width = w + 'px';
    el.style.height = h + 'px';
  };
  return (d, l) => {
    const turn = ease(0.01, 0.44, l),
      r = d * (1 - turn),
      sheet = ease(0.09, 0.4, l),
      away = ease(0.06, 0.3, l),
      focus = ease(0.16, 0.62, l),
      swap = ease(0.25, 0.4, l),
      reveal = ease(0.43, 0.79, l);
    const D = (a, b) => mix(a, b, d),
      F = (a, b) => mix(a, b, focus);
    pose(
      report,
      mix(D(479.5, 479.5), 583, turn),
      mix(D(447, 436), 450, turn),
      0,
      r,
      D(-4.5, -11) * (1 - turn),
      mix(D(795, 755) / 832, 1, turn),
    );
    fade(report, 1 - away);
    pose(
      claim,
      mix(D(494.5, 470), 590, turn),
      mix(D(637.3, 640), 510, turn),
      182 * r,
      r,
      D(-4.5, -11) * (1 - turn),
      D(795 / 832, 704 / 752),
    );
    claim.style.boxShadow =
      'inset 0 0 0 1.6px #c8d6ea,0 ' + 22 * d + 'px ' + 46 * d + 'px -5px rgba(20,77,66,' + 0.22 * d + ')';
    fade(claim, 1 - away);
    pose(paper, 720, 450 + 24 * (1 - sheet), 0, 0, 0, 0.91 + 0.09 * sheet);
    fade(paper, sheet);
    const tilt = r * (1 - focus),
      rot = -11 * tilt;
    for (let i = 0; i < 2; i++) {
      const n = i ? bad : good;
      const step = i ? ease(0.2, 0.665, l) : focus,
        K = (a, b) => mix(a, b, step);
      const wide = K(516, 569),
        height = i ? K(252, 187) : K(338, 174);
      dim(n, wide, height);
      const depth = i ? ease(0.05, 0.96, d) : d;
      const cx = K(mix(1121, i ? 1064 : 1056.5, depth), 468.5);
      const cy = K(i ? mix(626, 594.65, depth) : mix(302, 287.8, depth), i ? 648.5 : 445);
      pose(n, cx, cy, (i ? 169 : 119) * tilt, tilt, rot, K(mix(1, (i ? 490 : 491) / 516, depth), 1));
      n.style.borderRadius = K(22, 13) + 'px';
      n.style.background = i
        ? 'rgb(255,' + K(255, 250) + ',' + K(255, 251) + ')'
        : 'rgb(' + K(255, 247) + ',255,' + K(255, 250) + ')';
      n.style.boxShadow =
        '0 17px 45px -4px rgba(17,60,50,' +
        0.19 * (1 - step) +
        '),inset 0 0 0 1.6px rgba(' +
        (i ? '238,154,172,' : '105,195,139,') +
        step +
        ')';
      const label = i ? no : yes;
      label.style.transform = pos(K(30, 21), K(28, 18)) + ' scale(' + K(1, i ? 186 / 216 : 145 / 174) + ')';
      fade(small[i], 1 - ease(0.13, 0.32, l));
      fade(big[i], ease(0.47, 0.64, l));
    }
    gap.style.transform = pos(F(32, 22), F(197, 131));
    fade(gap, 1 - 4 * swap * (1 - swap));
    const pull = ease(0.04, 0.455, l);
    const scale = D(1, 491 / 516);
    const base =
      pos(D(1121, 1056.5), D(302, 287.8), 119 * tilt) +
      ' rotateX(' +
      23 * tilt +
      'deg) rotateY(' +
      -19 * tilt +
      'deg) rotateZ(' +
      rot +
      'deg) scale(' +
      mix(scale, 1, pull) +
      ')';
    citation.style.transform =
      base +
      ' ' +
      pos(
        mix(-232, 804 - D(1121, 1056.5), pull) - 23 * reveal,
        mix(55, 343 - D(302, 287.8), pull) - 23 * reveal,
        0.5,
      );
    dim(citation, 464 + 83 * pull + 46 * reveal, 90 + 259 * reveal);
    citation.style.boxShadow = '0 20px 46px -4px rgba(14,72,51,' + 0.215 * pull + ')';
    citation.style.padding = 23 * reveal + 'px';
    fade(excerpt, ease(0.65, 0.815, l));
    const travel = ease(0.29, 0.59, l),
      press = Math.sin(Math.PI * ease(0.52, 0.69, l));
    fade(cursor, ease(0.28, 0.44, l));
    cursor.style.transform =
      pos(mix(809, 607, travel), mix(576, 480, travel) - 41 * Math.sin(Math.PI * travel)) +
      ' scale(' +
      (1 - 0.15 * press) +
      ')';
    marks.forEach((n, i) => {
      const from = [0.53, 0.625, 0.738, 0.843, 0.946][i];
      n.style.setProperty('--progress', 100 * ease(from, Math.min(1, from + 0.11), l) + '%');
    });
  };
}

export function makeHealth(world) {
  const find = (s) => world.querySelector('.hc-' + s);
  const pick = find('pick'),
    draft = find('draft'),
    action = find('run'),
    editor = find('edit'),
    editContent = find('edit-content'),
    cursor = find('pointer'),
    drawer = find('drawer'),
    arrowhead = drawer.querySelector('.hc-chevron');
  const results = [...world.querySelectorAll('.hc-result')],
    rows = [...drawer.querySelectorAll('.hc-line')],
    paras = [...world.querySelectorAll('.hc-par')];

  const pos = (x, y, z = 0) => 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
  const show = (n, amount) => {
    n.style.opacity = amount;
    n.style.visibility = amount > 0.001 ? 'visible' : 'hidden';
  };
  function place(n, x, y, z, t, angle, s, sy = s) {
    n.style.transform =
      pos(x, y, z) +
      ' rotateX(' +
      23 * t +
      'deg) rotateY(' +
      -17 * t +
      'deg) rotateZ(' +
      angle +
      'deg) scale(' +
      s +
      ',' +
      sy +
      ') translate(-50%,-50%)';
  }
  const lift = [83, 124, 176];
  const left = [1067.5, 1074.5, 1055],
    top = [193, 418.5, 647.5],
    scale = [493 / 562, 491 / 562, 536 / 562];
  return (depth, look) => {
    const d = depth,
      l = look,
      turn = ease(0.04, 0.58, l),
      D = (a, b) => mix(a, b, d),
      L = (a, b) => mix(a, b, turn);
    const fall = d * (1 - turn),
      hide = ease(0.047, 0.35, l),
      settle = ease(0.22, 0.69, l),
      fadeOld = 1 - ease(0.14, 0.39, l);

    const panelDepth = d * fadeOld;
    const w = D(707, 658),
      h = D(715.5, 577);
    pick.style.height = (h * 748) / w + 'px';
    place(
      pick,
      D(439.5, 390) - 138 * hide,
      D(448, 401.5) + 29 * hide,
      28 * panelDepth,
      panelDepth,
      D(-4.5, -11) * (1 - hide),
      (w / 748) * (1 - 0.12 * hide),
    );
    show(pick, 1 - hide);
    const tilt = ease(0.025, 1, d),
      pulse = Math.sin(Math.PI * ease(0.03, 0.53, d));
    place(
      action,
      mix(462.8, 438, tilt) - 97 * hide,
      mix(738.5, 704.5, tilt) + 34 * hide,
      163 * tilt * (1 - hide),
      tilt * (1 - hide),
      mix(-4.5, -11, tilt) * (1 - hide),
      mix(707 / 748, 0.88, tilt) * (1 - 0.02 * pulse - 0.09 * hide),
    );
    action.style.boxShadow =
      '0 ' + (4 + 19 * tilt) + 'px ' + (9 + 30 * tilt) + 'px rgba(25,63,154,' + (0.13 + 0.1 * tilt) + ')';
    show(action, 1 - hide);
    place(draft, L(505, 416), L(443, 450), -165 * fall, fall, -11 * fall, L(744 / 648, 1), L(638 / 712, 1));
    show(draft, Math.max(ease(0.007, 0.51, d), ease(0.035, 0.35, l)));
    draft.style.borderRadius = '22px ' + 22 * (1 - settle) + 'px ' + 22 * (1 - settle) + 'px 22px';
    show(find('long'), 0.67 * fadeOld);
    show(find('title'), 0.6 + 0.4 * settle);
    paras.forEach((p, i) => show(p, ease(0.25 + 0.04 * i, 0.48 + 0.04 * i, l)));
    for (let i = 0; i < 3; i++) {
      const a = ease(0.015 * i, 0.87 + i * 0.065, d);
      const exit = ease(0.018 + 0.046 * i, 0.29 + 0.05 * i, l),
        angle = a * (1 - exit);
      const x = mix(1095, left[i], a),
        y = mix(211 + i * 237, top[i], a);
      const zoom = mix(1, scale[i], a) + (i === 2 ? 0.045 * a : 0);
      place(
        results[i],
        x + 65 * exit,
        y + exit * (660 - y) * 0.37,
        lift[i] * angle,
        angle,
        -11 * angle,
        zoom * (1 - 0.16 * exit),
      );
      show(results[i], 1 - exit);
      if (i === 2)
        results[i].style.boxShadow =
          'inset 0 0 0 ' +
          2.6 * angle +
          'px #6095ff,0 15px 39px rgba(50,23,135,' +
          (0.16 + 0.15 * angle) +
          ')';
    }
    const panel = ease(0.125, 0.425, l),
      showHeader = ease(0.25, 0.43, l);
    const travel = ease(0.43, 0.93, l),
      open = 1 - (1 - travel) ** 1.58;
    place(editor, 1044 + 53 * (1 - panel), 450, 0, 0, 0, 1);
    show(editor, panel);
    editContent.style.opacity = 0.83 - 0.31 * open;
    const size = mix(618 / 705, 1, open),
      height = 75 + 336 * open;
    const leftEdge = mix(736, 687, open),
      topEdge = 806 + 13 * open - size * height;
    drawer.style.transform = pos(leftEdge, topEdge + 12 * (1 - showHeader)) + ' scale(' + size + ')';
    drawer.style.height = height + 'px';
    show(drawer, showHeader);
    arrowhead.style.transform = 'rotate(' + 180 * (1 - ease(0.41, 0.71, l)) + 'deg)';
    rows.forEach((row, i) => {
      const enter = ease(0.505 + i * 0.082, 0.706 + i * 0.094, l);
      row.style.transform = pos(0, 14 * (1 - enter));
      show(row, enter);
    });
    const move = ease(0.16, 0.44, l),
      press = Math.sin(Math.PI * ease(0.365, 0.512, l));
    const cx = mix(1098, leftEdge + 650 * size, move) + 48 * Math.sin(Math.PI * move);
    const cy = mix(600, topEdge + 49 * size, move) - 19 * Math.sin(Math.PI * move);
    cursor.style.transform = pos(cx, cy) + ' scale(' + (0.742 - 0.105 * press) + ')';
    show(cursor, ease(0.175, 0.35, l));
  };
}
