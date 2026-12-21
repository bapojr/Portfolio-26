import { createStack } from './stack.js';
import { projects } from './projects.js';
import { connectInteraction, createPreview } from './preview.js';

const number = (value) => String(value).padStart(2, '0');

function present(root, project, index, reduced, register) {
  const { id, title, category, description, tags, chapters, href, published } = project;
  const link = document.createElement('a');
  link.href = '#' + id;
  link.dataset.cursor = 'projects.' + id;
  link.textContent = number(index + 1) + ' ' + (project.navTitle ?? title);
  root.querySelector('nav').append(link);

  const article = document.createElement('article');
  const stop = document.createElement('span');
  stop.className = 'work-stop';
  stop.setAttribute('aria-hidden', 'true');
  root.prepend(stop);
  article.tabIndex = -1;
  article.className = 'work-project';
  article.setAttribute('aria-labelledby', id + '-title');
  article.innerHTML = `
      <div class="work-copy">
        <p class="work-category">${category}</p>
        <h3 id="${id}-title" data-cursor="projects.${id}">${title}</h3>
        <p class="work-description">${description}</p>
        <ul class="work-tags">${tags.map((tag) => `<li>${tag}</li>`).join('')}</ul>
      </div>
      <figure class="work-figure">
        <figcaption><span>#</span> ${title} · ${chapters ? chapters.length + ' Chapters' : 'Case Study'}</figcaption>
        <button type="button" class="work-preview" data-cursor="projects.${id}" data-art="${id}" aria-pressed="false"
          aria-label="${title}: ${project.preview}"></button>
      </figure>
      ${
        published && href
          ? `<a class="work-action" data-cursor="projects.open" href="${href}">View Case Study
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M3 15 15 3M4 3h11v11"/>
        </svg></a>`
          : '<span class="work-action" data-cursor="projects.pending" aria-disabled="true">Case Study Coming Soon</span>'
      }
    `;
  root.querySelector('.work-stage').append(article);
  const preview = createPreview(article.querySelector('button'), project, reduced, register);
  return { id, article, link, preview, stop };
}

export function createWork(root) {
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = root.querySelector('.work-bar');
  bar.querySelector('span').textContent = `[${number(projects.length)}]`;
  const stage = root.querySelector('.work-stage');
  const stack = createStack(stage);
  const rows = projects.map((project, index) => present(root, project, index, reduced, (world) => {
    stack.register(index, rows[index].preview.button, world, project.stack);
    if (pinned) update();
  }));
  const interaction = connectInteraction(
    rows.map((row) => row.preview),
    signal,
  );
  const nearby = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        rows.find((row) => row.article === entry.target).preview.load();
        nearby.unobserve(entry.target);
      }
    },
    { rootMargin: '100% 0px' },
  );

  const viewport = root.querySelector('.work-viewport');
  const desktop = matchMedia('(min-width: 901px) and (min-height: 640px)');
  let pinned, start, step, active, frame;

  function select(index) {
    if (active === index) return;
    active = index;
    rows.forEach(({ article, link }, i) => {
      article.inert = pinned && i !== index;
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function update() {
    frame = 0;
    if (pinned) {
      // Four intervals for five stops. The last assembly ends at the
      // sticky boundary, without a spare interval after the last anchor.
      const last = rows.length - 1;
      const position = Math.max(0, (scrollY - Math.round(start)) / step);
      const pair = Math.min(last, Math.floor(position));
      const span = pair === last - 1 ? .82 : .75;
      const t = pair === last ? 0 : Math.max(0, Math.min(1, (position - pair - .18) / span));
      const index = pair + Number(t >= .5);
      stage.style.setProperty('--copy-focus', Math.min(1, Math.abs(t - .5) * 6));
      interaction.update(index, t);
      select(index);
      stack.show(pair, t);
      return;
    }

    const center = scrollY + innerHeight / 2;
    let closest = 0;
    rows.forEach((row, i) => {
      if (Math.abs(row.center - center) < Math.abs(rows[closest].center - center)) closest = i;
      row.preview.progress((scrollY - row.start) / row.range);
    });
    select(closest);
  }

  function measure() {
    const height = document.documentElement.clientHeight;
    const previous = pinned ? (scrollY - start) / step : -1;
    const candidate = desktop.matches && !reduced.matches;
    root.toggleAttribute('data-pinned', candidate);
    const fits = candidate && stage.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top <= height - 12;
    root.toggleAttribute('data-pinned', fits);
    if (pinned !== fits) {
      interaction.dismiss();
      interaction.update(undefined, 0);
      stack.show(0, 0);
      pinned = fits;
      active = undefined;
      for (const { article, stop, id } of rows) {
        (pinned ? article : stop).removeAttribute('id');
        (pinned ? stop : article).id = id;
        stop.hidden = !pinned;
      }
    }

    start = root.getBoundingClientRect().top + scrollY;
    step = Math.round(height * .96);
    if (pinned) {
      root.style.setProperty('--travel', step * (rows.length - 1) + 'px');
      rows.forEach(({ stop }, i) => stop.style.top = i * step + 'px');
      if (previous >= 0 && previous <= rows.length - 1) {
        const top = start + previous * step;
        if (Math.abs(scrollY - top) > 1) window.scrollTo({ top, behavior: 'instant' });
      }
    } else {
      const anchor = bar.offsetHeight + 20;
      root.style.setProperty('--anchor', anchor + 'px');
      const end = document.documentElement.scrollHeight - height;
      for (const row of rows) {
        const rect = row.article.getBoundingClientRect();
        const image = row.preview.button.getBoundingClientRect();
        row.center = rect.top + scrollY + rect.height / 2;
        row.start = rect.top + scrollY - anchor;
        row.range = Math.max(1, Math.min(end, image.top + scrollY - anchor) - row.start);
      }
    }
    rows.forEach(({ preview }) => {
      preview.resize();
      if (pinned) preview.flatten();
    });
    if (pinned) stack.resize(rows[0].preview.button);
    update();
  }

  const layout = new ResizeObserver(measure);
  layout.observe(document.body);
  layout.observe(stage);
  layout.observe(bar);
  layout.observe(root.querySelector('.work-intro'));
  for (const { article, link, preview } of rows) {
    nearby.observe(article);
    link.addEventListener('click', () => {
      interaction.dismiss();
      preview.load();
    }, { signal });
  }
  window.addEventListener('resize', measure, { signal });
  window.addEventListener('scroll', () => {
    if (!pinned) interaction.dismiss();
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true, signal });
  reduced.addEventListener('change', measure, { signal });
  measure();

  const destination = rows.find(row => '#' + row.id === location.hash);
  if (destination) {
    destination.preview.load();
    (pinned ? destination.stop : destination.article).scrollIntoView({ behavior: 'instant' });
  }

  return () => {
    controller.abort();
    layout.disconnect();
    nearby.disconnect();
    cancelAnimationFrame(frame);
    interaction.dismiss();
  };
}
