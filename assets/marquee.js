const spaces = [
  'AI Products', 'Healthcare', 'SaaS', 'Creative Tools', 'Research & Education',
  'AI Agents', 'Productivity Tools', 'Scientific Visualization',
];

const skills = [
  'Product Design', 'Human-Centered AI', 'Interaction Design', 'UX Research',
  'Information Architecture', 'Design Systems', 'Prototyping', 'Growth Design',
  'Systems Thinking', 'Creative Coding',
];

const pixelsPerSecond = 24;

function icon(type) {
  const path = type === 'spaces'
    ? 'M8 1 15 8 8 15 1 8Z M4.5 4.5l7 7m0-7-7 7'
    : 'M3 5V3h10v2M8 3v10m-2 0h4';
  return `<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor"
    stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`;
}

function createRow(root, type, items) {
  const row = document.createElement('div');
  row.className = 'marquee__row marquee__row--' + type;
  const track = document.createElement('div');
  track.className = 'marquee__track';
  const list = document.createElement('ul');
  list.setAttribute('aria-label', type === 'spaces' ? 'Spaces' : 'Skills');
  for (const item of items) {
    const chip = document.createElement('li');
    chip.innerHTML = icon(type);
    chip.append(item);
    list.append(chip);
  }
  track.append(list);
  row.append(track);
  root.append(row);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function fit() {
    // The trailing padding is one chip gap, so the seam has the same spacing.
    const width = list.getBoundingClientRect().width;
    if (!width) return;
    const copies = reduced.matches ? 1 : Math.ceil(row.clientWidth / width) + 1;
    while (track.childElementCount > copies) track.lastElementChild.remove();
    while (track.childElementCount < copies) {
      const copy = list.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.append(copy);
    }
    track.style.setProperty('--travel', -width + 'px');
    track.style.setProperty('--duration', width / pixelsPerSecond + 's');
  }

  const observer = new ResizeObserver(fit);
  observer.observe(list);
  observer.observe(row);
  reduced.addEventListener('change', fit);
  fit();

  row.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') track.style.animationPlayState = 'paused';
  });
  row.addEventListener('pointerleave', () => track.style.animationPlayState = 'running');
}

export function createMarquee(root) {
  root.querySelector('h2').insertAdjacentHTML('afterbegin', icon('spaces'));
  root.querySelector('[data-counts]').textContent = `${spaces.length} spaces · ${skills.length} skills`;
  createRow(root, 'spaces', spaces);
  createRow(root, 'skills', skills);
}
