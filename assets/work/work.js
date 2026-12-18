import { projects } from './projects.js';
import { connectInteraction, createPreview } from './preview.js';

const number = (value) => String(value).padStart(2, '0');

function present(root, project, index, reduced) {
  const { id, title, category, description, tags, chapters, href, published } = project;
  const link = document.createElement('a');
  link.href = '#' + id;
  link.textContent = number(index + 1) + ' ' + title;
  root.querySelector('nav').append(link);

  const article = document.createElement('article');
  article.id = id;
  article.tabIndex = -1;
  article.className = 'work-project';
  article.setAttribute('aria-labelledby', id + '-title');
  article.innerHTML = `
    <div class="work-pin">
      <div class="work-copy">
        <p class="work-category">${category}</p>
        <h3 id="${id}-title">${title}</h3>
        <p class="work-description">${description}</p>
        <ul class="work-tags">${tags.map((tag) => `<li>${tag}</li>`).join('')}</ul>
      </div>
      <figure class="work-figure">
        <figcaption><span>#</span> ${title} · ${chapters ? chapters.length + ' Chapters' : 'Case Study'}</figcaption>
        <button type="button" class="work-preview" data-art="${id}" aria-pressed="false"
          aria-label="${title}: ${project.preview}"></button>
      </figure>
      ${
        published && href
          ? `<a class="work-action" href="${href}">View Case Study
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M3 15 15 3M4 3h11v11"/>
        </svg></a>`
          : '<span class="work-action" aria-disabled="true">Case Study Coming Soon</span>'
      }
    </div>`;
  root.append(article);
  const preview = createPreview(article.querySelector('button'), project, reduced);
  return { article, link, preview, pin: article.firstElementChild };
}

export function createWork(root) {
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = root.querySelector('.work-bar');
  bar.querySelector('span').textContent = `[${number(projects.length)}]`;
  const rows = projects.map((project, index) => present(root, project, index, reduced));
  const dismiss = connectInteraction(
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

  let active, frame;
  function update() {
    frame = 0;
    const center = scrollY + innerHeight * 0.5;
    let closest = rows[0];
    for (const row of rows) {
      if (Math.abs(row.center - center) < Math.abs(closest.center - center)) closest = row;
      row.preview.progress((scrollY - row.start) / row.range);
    }
    if (closest === active) return;
    active?.link.removeAttribute('aria-current');
    active = closest;
    active.link.setAttribute('aria-current', 'location');
  }

  // Cache document coordinates. A short screen can scroll the copy above the
  // viewport before the artwork pins, keeping the whole preview reachable.
  function measure() {
    const anchor = bar.offsetHeight + 20;
    const viewport = document.documentElement.clientHeight;
    for (const row of rows) {
      const rect = row.article.getBoundingClientRect();
      const height = row.pin.getBoundingClientRect().height;
      row.top = Math.min(Math.max(anchor, viewport * 0.115), viewport - height - 28);
      row.start = rect.top + scrollY - row.top;
      row.center = rect.top + scrollY + rect.height / 2;
      row.range = Math.max(1, rect.height - height);
    }
    for (const row of rows) {
      row.article.style.setProperty('--pin', row.top + 'px');
      row.article.style.setProperty('--anchor', Math.max(anchor, row.top) + 'px');
      row.preview.resize();
    }
    // Leave enough room for the final artwork to finish recomposing.
    const last = rows.at(-1);
    const clearance = viewport - last.top - last.pin.offsetHeight;
    root.style.setProperty('--end-space', Math.ceil(clearance) + 'px');
    update();
  }

  const layout = new ResizeObserver(measure);
  layout.observe(document.body);
  layout.observe(bar);
  for (const { article, pin } of rows) {
    nearby.observe(article);
    layout.observe(article);
    layout.observe(pin);
  }
  window.addEventListener('resize', measure, { signal });
  window.addEventListener(
    'scroll',
    () => {
      dismiss();
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true, signal },
  );
  reduced.addEventListener('change', measure, { signal });
  measure();

  // Keep native fragment history, including back/forward and copied links.
  for (const { link, preview } of rows) {
    link.addEventListener(
      'click',
      () => {
        dismiss();
        preview.load();
      },
      { signal },
    );
  }
  const destination = rows.find((row) => '#' + row.article.id === location.hash);
  if (destination) {
    destination.preview.load();
    destination.article.scrollIntoView({ behavior: 'instant' });
  }

  return () => {
    controller.abort();
    layout.disconnect();
    nearby.disconnect();
    cancelAnimationFrame(frame);
    dismiss();
  };
}
