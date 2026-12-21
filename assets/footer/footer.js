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
            <svg viewBox="0 0 76 78" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
              <g class="palm">
                <path fill="#ffcc83" d="M27 65C17 57 16 46 8 39 4 34 9 29 15 32L24 39 13 17C10 10 18 8 21 13L32 32 25 10C23 3 32 1 34 8L41 29 39 10C38 3 47 3 48 10L51 32 54 19C56 13 63 15 63 21L61 45C60 57 56 66 47 69Q37 73 27 65Z"/>
                <path d="M24 39Q37 39 40 52M44 62Q51 59 52 53" stroke-width="2.5"/>
              </g>
              <path d="M4 18Q4 11 10 6M68 49Q69 43 72 40" stroke="#305aff"/>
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
