import { controls, clamp } from './hero-geometry.js';
import { isCurrentPage } from './site-config.js';

const icons = {
  closePanel: '<rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="M8 4v12m5.5-8-2 2 2 2"/>',
  close: '<path d="m5.5 5.5 9 9m0-9-9 9"/>',
  page: '<path d="M5 2.5h6l4 4v11H5zM11 2.5v4h4"/>',
  frame: '<path d="M7.5 3 6 17m8-14-1.5 14M3.5 7.5h13m-13 5h13"/>',
  text: '<path d="M4 6V4h12v2m-6-2v12m-3.5 0h7"/>',
  chevron: '<path d="m7 4 6 6-6 6"/>',
};

function element(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function icon(name) {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="workspace-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  return template.content.firstElementChild;
}

function button(className, text) {
  const control = element('button', className, text);
  control.type = 'button';
  return control;
}

function closeButton(label, symbol) {
  const control = button('panel-icon-button');
  control.setAttribute('aria-label', label);
  control.append(icon(symbol));
  return control;
}

function createPages(config) {
  const section = element('section', 'panel-section panel-pages');
  section.append(element('h3', 'panel-section-title', 'Pages'));
  const list = element('ul', 'panel-list');
  const current = config.pages.find(page => isCurrentPage(page.href))
    ?? (isCurrentPage(config.home.href) ? config.home : null);
  for (const page of [config.home, ...config.pages]) {
    const { label, href } = page;
    const item = element('li', '');
    const row = element(href ? 'a' : 'span', 'panel-row');
    row.append(icon('page'), element('span', 'panel-row-name', label));
    if (href) {
      row.href = href;
      if (page.cursor) row.dataset.cursor = page.cursor;
      if (page === current) row.setAttribute('aria-current', 'page');
    } else {
      row.setAttribute('aria-disabled', 'true');
      row.append(element('span', 'panel-row-note', 'Coming soon'));
    }
    item.append(row);
    list.append(item);
  }
  section.append(list);
  return section;
}

function createSidebar(config, canvas, selection) {
  const panel = element('aside', 'workspace-panel workspace-sidebar');
  panel.id = 'workspace-sidebar';
  panel.setAttribute('aria-labelledby', 'workspace-sidebar-title');

  const header = element('header', 'panel-header');
  const title = element('h2', '', config.title);
  title.id = 'workspace-sidebar-title';
  const close = closeButton('Close workspace sidebar', 'closePanel');
  header.append(title, close);

  const tabs = element('div', 'panel-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Workspace browser');
  const layersTab = button('panel-tab', 'Layers');
  const assetsTab = button('panel-tab', 'Assets');
  const layersPane = element('div', 'panel-section panel-tab-content');
  const assetsPane = element('div', 'panel-section panel-tab-content');
  const sections = [[layersTab, layersPane, 'layers'], [assetsTab, assetsPane, 'assets']];

  function showTab(active) {
    selection.hover(null, 'layers');
    for (const [tab, content, id] of sections) {
      tab.setAttribute('aria-selected', id === active);
      tab.tabIndex = id === active ? 0 : -1;
      content.hidden = id !== active;
    }
  }

  for (const [tab, content, id] of sections) {
    tab.id = 'workspace-tab-' + id;
    content.id = 'workspace-pane-' + id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', content.id);
    content.setAttribute('role', 'tabpanel');
    content.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => showTab(id));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : id === 'layers' ? 1 : 0;
      showTab(sections[next][2]);
      sections[next][0].focus();
    });
    tabs.append(tab);
  }

  const tree = element('details', 'panel-tree');
  tree.open = true;
  const summary = element('summary', 'panel-row');
  const frameName = element('span', 'panel-row-name');
  summary.append(icon('chevron'), icon('frame'), frameName);
  const rows = new Map();
  const children = element('ul', 'panel-list panel-tree-children');
  function addRows(parent, list) {
    for (const layer of selection.layers.filter(candidate => candidate.parent === parent)) {
      if (rows.has(layer.id)) continue;
      const row = button('panel-row panel-layer-row');
      row.dataset.layerRow = layer.id;
      row.append(icon(icons[layer.type] ? layer.type : 'frame'), element('span', 'panel-row-name', layer.label));
      row.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'touch') selection.hover(layer.id, 'layers');
      });
      row.addEventListener('pointerleave', () => selection.hover(null, 'layers'));
      row.addEventListener('click', () => selection.select(layer.id, 'layers'));
      rows.set(layer.id, row);
      const node = element('li', '');
      node.append(row);
      const descendants = element('ul', 'panel-list panel-tree-children');
      addRows(layer.id, descendants);
      if (descendants.childElementCount) node.append(descendants);
      list.append(node);
    }
  }
  addRows('home', children);
  tree.append(summary, children);
  tree.addEventListener('toggle', () => {
    if (!tree.open) selection.hover(null, 'layers');
  });
  layersPane.append(tree);

  if (config.assets?.length) {
    const list = element('ul', 'panel-list');
    for (const asset of config.assets) list.append(element('li', 'panel-row', asset.label));
    assetsPane.append(list);
  } else {
    assetsPane.append(element('p', 'panel-empty', 'Portfolio assets will appear here as they’re added.'));
  }

  function update({ selected, hovered, tool }) {
    const current = selection.layers;
    if (rows.size !== current.length || current.some(layer => !rows.has(layer.id))) {
      const ids = new Set(current.map(layer => layer.id));
      for (const [id, row] of rows) {
        if (!ids.has(id)) {
          row.parentElement.remove();
          rows.delete(id);
        }
      }
      addRows('home', children);
    }
    const device = canvas.element.querySelector('[data-frame-device]').textContent.trim();
    frameName.textContent = `${config.home.label} · ${device}`;
    for (const [id, row] of rows) {
      row.disabled = tool !== 'select';
      row.setAttribute('aria-pressed', id === selected?.id);
      row.toggleAttribute('data-hovered', id === hovered?.id);
    }
  }

  panel.append(header, createPages(config), tabs, layersPane, assetsPane);
  return { panel, close, showLayers: () => showTab('layers'), update };
}

function createDesignPanel() {
  const panel = element('aside', 'workspace-panel workspace-design');
  panel.setAttribute('aria-label', 'Design properties');
  panel.inert = true;
  const header = element('header', 'panel-header panel-design-header');
  const headings = element('div', 'panel-design-headings');
  headings.append(element('h2', '', 'Design'));
  for (const label of ['Prototype', 'Inspect']) {
    const disabled = button('panel-design-disabled', label);
    disabled.disabled = true;
    headings.append(disabled);
  }
  const close = closeButton('Close Design properties', 'close');
  header.append(headings, close);

  const geometry = element('section', 'panel-section');
  const name = element('h3', 'panel-section-title');
  const geometryFields = element('dl', 'panel-fields');
  const text = element('section', 'panel-section');
  text.append(element('h3', 'panel-section-title', 'Text'));
  const textFields = element('dl', 'panel-fields');
  const fill = element('section', 'panel-section');
  fill.append(element('h3', 'panel-section-title', 'Fill'));
  const fillFields = element('dl', 'panel-fields panel-fill');

  function field(parent, label, badge, key) {
    const row = element('div', 'panel-field');
    const term = element('dt', '', label);
    if (badge) {
      term.className = 'panel-visually-hidden';
      const visible = element('span', 'panel-field-key', badge);
      visible.setAttribute('aria-hidden', 'true');
      row.append(visible);
    }
    const value = element('dd', 'panel-field-value');
    value.dataset.property = key;
    row.append(term, value);
    parent.append(row);
    return value;
  }

  const positions = [
    ['Horizontal position', 'X', 'x'], ['Vertical position', 'Y', 'y'],
    ['Width', 'W', 'width'], ['Height', 'H', 'height'],
  ].map(([label, badge, key]) => [key, field(geometryFields, label, badge, key)]);
  const angle = field(geometryFields, 'Rotation', '∠', 'rotation');
  const leading = field(textFields, 'Line height', '↕', 'leading');
  const family = field(textFields, 'Typeface', 'Ff', 'font');
  const weight = field(textFields, 'Weight', '', 'weight');
  const size = field(textFields, 'Font size', 'Aa', 'size');
  const tracking = field(textFields, 'Letter spacing', '|A|', 'tracking');
  const colour = field(fillFields, 'Colour', '', 'colour');
  const opacity = field(fillFields, 'Opacity', '', 'opacity');
  for (const entry of [colour, opacity]) entry.previousElementSibling.className = 'panel-visually-hidden';
  const swatch = element('span', 'panel-swatch');
  swatch.setAttribute('aria-hidden', 'true');
  const rgb = element('span', '');
  colour.append(swatch, rgb);

  geometry.append(name, geometryFields);
  text.append(textFields);
  fill.append(fillFields);
  panel.append(header, geometry, text, fill);

  function update(layer) {
    name.textContent = layer.label;
    for (const [key, value] of positions) value.textContent = Math.round(layer.bounds[key]);
    const style = getComputedStyle(layer.text ?? layer.element);
    const rotation = getComputedStyle(layer.element).rotate;
    angle.textContent = rotation === 'none' ? '0°' : rotation.replace('deg', '°');
    text.hidden = !layer.text;
    leading.textContent = parseFloat(style.lineHeight).toFixed(1) + 'px';
    const fontSize = parseFloat(style.fontSize);
    family.textContent = style.fontFamily.split(',')[0].replace(/["']/g, '');
    weight.textContent = style.fontWeight;
    size.textContent = String(Math.round(fontSize * 10) / 10);
    const percentage = (parseFloat(style.letterSpacing) || 0) / fontSize * 100;
    tracking.textContent = Math.round(percentage * 10) / 10 + '%';
    const color = layer.element.dataset.ink ?? style.color;
    colour.parentElement.hidden = !layer.text && !layer.element.dataset.ink;
    const channels = color.startsWith('#') ? [] : color.match(/[\d.]+/g) ?? [];
    swatch.style.backgroundColor = color;
    rgb.textContent = channels.length >= 3 ? `RGB(${channels.slice(0, 3).join(', ')})` : color;
    let effectiveOpacity = Number(channels[3] ?? 1);
    for (let target = layer.text ?? layer.element; target; target = target.parentElement) {
      effectiveOpacity *= Number(getComputedStyle(target).opacity);
    }
    opacity.textContent = Math.round(effectiveOpacity * 100) + '%';
  }
  return { panel, close, update };
}

export function createWorkspacePanels(workspace, canvas, navigation, board, selection) {
  const sidebar = createSidebar(navigation, canvas, selection);
  const design = createDesignPanel();
  const narrow = matchMedia('(max-width: 700px)');
  let sidebarOpen = false;
  let designWanted = false;
  let front = 'layers';
  let revision = 0;
  let selectionState;

  function render() {
    const selected = selectionState?.selected;
    const showDesign = Boolean(designWanted && selected && (!narrow.matches || !sidebarOpen || front === 'design'));
    const showSidebar = sidebarOpen && (!narrow.matches || !showDesign);
    board.setSidebarOpen(showSidebar);
    sidebar.panel.toggleAttribute('data-open', showSidebar);
    sidebar.panel.inert = !showSidebar;
    sidebar.panel.setAttribute('aria-hidden', !showSidebar);
    design.panel.toggleAttribute('data-open', showDesign);
    design.panel.inert = !showDesign;
    if (showDesign) {
      design.update(selected);
      positionInspector(workspace, design.panel, selected);
    }
  }

  board.sideToggle.addEventListener('click', () => {
    sidebarOpen = true;
    front = 'layers';
    sidebar.showLayers();
    render();
    sidebar.close.focus({ preventScroll: true });
  });
  sidebar.close.addEventListener('click', () => {
    sidebarOpen = false;
    selection.hover(null, 'layers');
    render();
    board.sideToggle.focus({ preventScroll: true });
  });
  design.close.addEventListener('click', () => {
    designWanted = false;
    front = 'layers';
    render();
    const target = sidebarOpen ? sidebar.close : selectionState?.selected?.control;
    selection.select(null);
    target?.focus({ preventScroll: true });
  });

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      sidebarOpen = false;
      selection.hover(null, 'layers');
      render();
    }
  });
  observer.observe(workspace);
  workspace.append(sidebar.panel, design.panel);
  narrow.addEventListener('change', render);
  selection.subscribe(state => {
    selectionState = state;
    const changed = state.selectionRevision !== revision;
    revision = state.selectionRevision;
    const focusDesign = changed && narrow.matches && Boolean(state.selected)
      && sidebar.panel.contains(document.activeElement);
    if (changed) {
      designWanted = Boolean(state.selected);
      if (designWanted) front = 'design';
    }
    sidebar.update(state);
    render();
    if (focusDesign && !design.panel.inert) design.close.focus({ preventScroll: true });
  });
}

// Prefer the content-grid corner. A dragged selection can displace the
// inspector to the opposite side without moving the canvas or its controls.
function positionInspector(root, panel, selected) {
  const frame = root.getBoundingClientRect(),
    w = panel.offsetWidth,
    h = panel.offsetHeight;
  const xInset = Math.max(12, Math.min(innerWidth * 0.075, (innerWidth - w) / 2));
  const canvas = root.querySelector('.canvas').getBoundingClientRect();
  const right = frame.right - xInset - w,
    left = canvas.left + xInset;
  const top = Math.max(10, canvas.top + 12);
  const bottom = Math.max(top, frame.bottom - h - 24);
  const bar = root.querySelector('[data-toolbar]').getBoundingClientRect();
  const b = selected.overlay.getBoundingClientRect();
  const avoid = controls(root);
  const others = [...root.querySelectorAll('.hero > .canvas-layer')].map((el) => el.getBoundingClientRect());
  const overlap = (x, y, r, gap) =>
    Math.max(0, Math.min(x + w, r.right + gap) - Math.max(x, r.left - gap)) *
    Math.max(0, Math.min(y + h, r.bottom + gap) - Math.max(y, r.top - gap));
  const xs = [right, left, frame.right - w - 12, canvas.left + 10, (frame.width - w) / 2];
  const ys = [
    Math.min(bottom, innerHeight - h - 8),
    bottom,
    bar.top - h - 12,
    b.top - h - 32,
    b.bottom + 34,
    top + 70,
    top,
  ];
  let best = Infinity;
  for (const a of xs)
    for (const c of ys) {
      const x = clamp(a, canvas.left + 6, frame.right - w - 8),
        y = clamp(c, top, bottom);
      const cost =
        overlap(x, y, b, 18) * 1000 +
        Math.max(0, y + h - innerHeight) * w * 5 +
        avoid.reduce((sum, r) => sum + overlap(x, y, r, 7) * 100, 0) +
        others.reduce((sum, r) => sum + overlap(x, y, r, 6), 0);
      if (cost >= best) continue;
      best = cost;
      // A closed inspector retains its last correction coordinates across resizes.
      panel.style.left = `min(${Math.round(x - frame.left)}px, 100% - var(--panel-width))`;
      panel.style.top = Math.round(y - frame.top) + 'px';
      if (!cost) return;
    }
}
