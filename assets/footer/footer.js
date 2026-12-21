import { watchHeading } from '../heading-accents.js';
import { navigation } from '../site-config.js';
import { layout, place, tools } from './tools.js';

const frame = '<span class="ft-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const clock = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});
const year = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' });

function contactLinks(container) {
  for (const { icon, href, cursor } of [...navigation.contact, navigation.resume]) {
    if (!href) continue;
    const link = document.createElement('a');
    link.dataset.cursor = cursor;
    const email = icon === 'email';
    link.href =
      email && !href.startsWith('mailto:')
        ? 'mailto:' + href
        : new URL(href, new URL('../../', import.meta.url)).href;
    link.textContent = email ? 'Email me' : icon === 'document' ? 'Résumé' : 'LinkedIn';
    link.classList.toggle('ft-primary', email);
    link.insertAdjacentHTML('beforeend', '<span aria-hidden="true">↗</span>');
    if (!email) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    container.append(link);
  }
}

function createBlock(tool, field) {
  const node = document.createElement('div');
  node.className = 'ft-block ft-' + tool.id;
  node.dataset.cursor = 'footer.objects';
  const artwork =
    tool.id === 'asterisk'
      ? `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="7.3" stroke-linecap="round">
         <path d="M31 5Q33 25 31 59M5 33Q24 30 59 32M12 13Q31 33 52 51M11 52Q34 28 52 11"/>
       </svg>`
      : `<img draggable="false" alt="" src="${new URL(
          tool.id === 'pointer' ? '../canvas-cursor.svg' : './icons/' + tool.id + '.svg',
          import.meta.url,
        )}">`;
  node.innerHTML = artwork + frame;
  field.append(node);
  return { tool, node };
}

class PortfolioFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="ft-wrap">
        <div class="ft-label"><span>[06]</span> GET IN TOUCH</div>
        <div class="ft-intro">
          <h2 data-cursor="footer.heading">Let's make<i class="heading-accent wave" aria-hidden="true">
            <svg viewBox="0 0 120 120" class="heading-ink">
              <g class="palm">
                <path class="cutout" d="M37 94C28 83 24 68 11 56 2 47 13 38 23 45L37 58 21 23C17 12 30 8 35 18L50 46 43 16C40 5 55 2 58 13L66 42 65 19C64 9 78 8 79 19L82 46 88 30C92 20 105 25 102 35L97 61C96 88 85 105 66 109 56 111 45 105 37 94Z"/>
                <path fill="#ffcd52" stroke="none" d="M37 94C28 83 24 68 11 56 2 47 13 38 23 45L37 58 21 23C17 12 30 8 35 18L50 46 43 16C40 5 55 2 58 13L66 42 65 19C64 9 78 8 79 19L82 46 88 30C92 20 105 25 102 35L97 61C96 88 85 105 66 109 56 111 45 105 37 94Z"/>
                <path fill="#f89b48" stroke="none" d="M13 54Q25 55 41 82C56 108 83 103 94 68Q88 117 56 107C32 98 30 71 13 54ZM29 31Q41 49 50 46L37 58ZM57 30L66 42 64 22 70 46 60 49ZM78 31L82 46 75 50Z"/>
                <path fill="none" d="M37 94C28 83 24 68 11 56 2 47 13 38 23 45L37 58 21 23C17 12 30 8 35 18L50 46 43 16C40 5 55 2 58 13L66 42 65 19C64 9 78 8 79 19L82 46 88 30C92 20 105 25 102 35L97 61C96 88 85 105 66 109 56 111 45 105 37 94Z"/>
                <path fill="none" stroke-width="3.2" d="M37 58Q54 56 61 78M75 85Q83 80 84 70M48 53L54 50M81 54L86 56"/>
                <path stroke="#fff0b3" stroke-width="4.8" d="M50 15L54 29M28 22L32 30M15 50L20 53"/>
              </g>
              <path class="cutout" d="M7 34Q3 22 9 14M105 80Q111 74 112 63"/>
              <path fill="none" d="M7 34Q3 22 9 14M105 80Q111 74 112 63"/>
            </svg>
          </i><br><span>something happen.${frame}</span></h2>
          <div class="ft-contact">
            <p>Whether it's an interesting problem, a design opportunity, or just a conversation about something you're building, I'd love to hear from you.</p>
            <div class="ft-actions"></div>
          </div>
        </div>
        <div class="ft-field" aria-hidden="true">
          <div class="ft-hint">
            <svg viewBox="0 0 27 31"><path d="M2 2L24.5 15.5 14 17.5 9 28Z" stroke="white" stroke-width="2" stroke-linejoin="round" fill="currentColor"/></svg>
            <span>Drag me!</span>
          </div>
        </div>
        <div class="ft-info">
          <span>© <span class="ft-year"></span> Sushrut Baporikar</span>
          <span>India · <time></time></span>
          <a href="#top" data-cursor="navigation.home">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </div>`;
    const field = this.querySelector('.ft-field');
    const blocks = tools.map((tool) => createBlock(tool, field));
    contactLinks(this.querySelector('.ft-actions'));
    const controller = new AbortController();
    const { signal } = controller;
    watchHeading(this.querySelector('h2'), signal);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let timer,
      simulation,
      loading,
      nearby = false,
      visible = false,
      started = false;

    const tick = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      this.querySelector('.ft-year').textContent = year.format(now);
      const time = this.querySelector('time');
      time.dateTime = now.toISOString();
      time.textContent = clock.format(now);
      timer = setTimeout(tick, 60000 - (now.getTime() % 60000));
    };

    function still() {
      field.classList.add('ft-still');
      const { height, shown } = layout(field, blocks);
      for (const block of shown) {
        const angle = block.tool.angle * 0.44;
        place(block, block.anchor, height - block.size * (0.5 + Math.abs(angle) * 0.3), angle);
      }
    }

    function sync() {
      if (reduce.matches) {
        simulation?.dispose();
        simulation = null;
        still();
        return;
      }
      const active = visible && !document.hidden;
      if (simulation) {
        simulation.setActive(active);
      } else if (nearby && !loading && !document.hidden) {
        loading = import('./physics.js')
          .then(({ createPhysics }) => {
            loading = null;
            if (signal.aborted || reduce.matches) return;
            simulation = createPhysics(field, blocks, started || field.classList.contains('ft-still'));
            field.classList.remove('ft-still');
            simulation.setActive(visible && !document.hidden);
            if (visible) started = true;
          })
          .catch(() => {
            if (!signal.aborted) still();
          });
      }
    }

    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby = true;
        preload.disconnect();
        sync();
      },
      { rootMargin: '480px' },
    );
    const view = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        visible = entry.isIntersecting && (started || entry.intersectionRatio >= 0.32);
        sync();
        if (visible && simulation) started = true;
      },
      { threshold: [0, 0.32] },
    );
    const resize = new ResizeObserver(() => {
      if (field.classList.contains('ft-still')) still();
      else simulation?.resize();
    });
    preload.observe(field);
    view.observe(field);
    resize.observe(field);
    reduce.addEventListener('change', sync, { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        tick();
        sync();
      },
      { signal },
    );
    window.addEventListener(
      'pagehide',
      (event) => {
        if (!event.persisted) this.disconnectedCallback();
        else {
          clearTimeout(timer);
          simulation?.setActive(false);
        }
      },
      { signal },
    );
    window.addEventListener(
      'pageshow',
      () => {
        tick();
        sync();
      },
      { signal },
    );
    this.querySelector('.ft-info a').addEventListener(
      'click',
      (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
        const top = document.querySelector('main') || document.body;
        if (!top.hasAttribute('tabindex')) {
          top.tabIndex = -1;
          top.addEventListener('blur', () => top.removeAttribute('tabindex'), { once: true });
        }
        top.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: reduce.matches ? 'instant' : 'smooth' });
      },
      { signal },
    );
    this.dispose = () => {
      controller.abort();
      clearTimeout(timer);
      preload.disconnect();
      view.disconnect();
      resize.disconnect();
      simulation?.dispose();
    };
    tick();
    sync();
  }

  disconnectedCallback() {
    this.dispose?.();
    this.dispose = null;
  }
}

customElements.define('portfolio-footer', PortfolioFooter);
