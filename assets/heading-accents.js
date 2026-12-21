const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function watchEyes(eyes, signal) {
  const pupils = eyes.querySelector('.pupils');
  let timer,
    entered = false;
  const blink = () => {
    eyes.classList.add('blink');
    schedule();
  };
  const schedule = () => {
    timer = setTimeout(blink, 4300 + Math.random() * 3600);
  };
  eyes.addEventListener('animationend', () => eyes.classList.remove('blink'), { signal });
  const heading = eyes.parentElement;
  heading.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const rect = eyes.firstElementChild.getBoundingClientRect();
      const dx = event.clientX - rect.left - rect.width / 2;
      const dy = event.clientY - rect.top - rect.height / 2;
      const distance = Math.max(Math.hypot(dx, dy), rect.width);
      pupils.style.translate = `${(4 * dx) / distance}px ${(6 * dy) / distance}px`;
    },
    { signal },
  );
  heading.addEventListener('pointerleave', () => pupils.style.removeProperty('translate'), { signal });
  let inView = false;
  function sync() {
    clearTimeout(timer);
    if (!inView || reduced.matches || document.hidden) return;
    if (entered) schedule();
    else blink();
    entered = true;
  }
  document.addEventListener('visibilitychange', sync, { signal });
  reduced.addEventListener('change', sync, { signal });
  return (visible) => {
    inView = visible;
    sync();
  };
}

export function watchHeading(heading, signal) {
  const eyes = heading.querySelector('.eyes');
  const blinking = eyes && watchEyes(eyes, signal);
  const hand = heading.querySelector('.palm');
  function wave() {
    if (reduced.matches || hand.getAnimations().length) return;
    hand.animate(
      [0, -13, 12, -9, 6, 0].map((angle) => ({
        transform: `rotate(${angle}deg)`,
        easing: 'ease-in-out',
      })),
      { duration: 810 },
    );
  }
  if (hand)
    heading.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType === 'mouse') wave();
      },
      { signal },
    );

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.at(-1).intersectionRatio >= 0.5;
      blinking?.(visible);
      if (!visible || heading.hasAttribute('data-entered')) return;
      heading.setAttribute('data-entered', '');
      if (hand) wave();
      if (!eyes) observer.disconnect();
    },
    { threshold: 0.5 },
  );
  observer.observe(heading);
  signal?.addEventListener('abort', () => observer.disconnect(), { once: true });
}
