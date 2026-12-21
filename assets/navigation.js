import { isCurrentPage } from './site-config.js';

const iconPaths = {
  panel: '<rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="M8 4v12m2.5-8 2 2-2 2"/>',
  chevron: '<path d="m5 8 5 5 5-5"/>',
  document: '<path d="M5 2.5h6l4 4v11H5z"/><path d="M11 2.5v4h4M7.5 10h5m-5 3h5"/>',
  email: '<rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="m3 6 7 5 7-5"/>',
  linkedin: '<rect x="2.5" y="2.5" width="15" height="15" rx="3"/><path d="M6.5 9v4.5m0-7v.1M10 13.5V9m0 1.5c.3-1 1.1-1.5 2-1.5 1.2 0 1.5 1 1.5 2v2.5"/>',
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function icon(name) {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="icon icon--${name}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
  return template.content.firstElementChild;
}

function button(className) {
  const node = element('button', className);
  node.type = 'button';
  return node;
}

function createMenu(group, trigger, id, entries, unavailableText) {
  const menu = element('div', 'dropdown');
  menu.id = `${id}-menu`;
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-labelledby', id);
  trigger.id = id;
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-controls', menu.id);
  trigger.setAttribute('aria-expanded', 'false');

  const items = entries.map(({ label, href, cursor, icon: iconName }) => {
    const item = href ? element('a', 'dropdown__item') : button('dropdown__item');
    item.tabIndex = -1;
    item.setAttribute('role', 'menuitem');
    if (href) {
      item.href = href;
      if (cursor) item.dataset.cursor = cursor;
      if (id === 'board-trigger' && isCurrentPage(href)) item.setAttribute('aria-current', 'page');
    }
    else item.setAttribute('aria-disabled', 'true');
    if (iconName) item.append(icon(iconName));
    item.append(element('span', 'dropdown__label', label));
    if (!href) item.append(element('span', 'dropdown__status', unavailableText));
    menu.append(item);
    return item;
  });

  function close(restoreFocus = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  }

  function open(index = 0) {
    if (!items.length) return;
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    items[index].focus();
  }

  trigger.addEventListener('click', () => {
    if (menu.hidden) open();
    else close(true);
  });

  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open(event.key === 'ArrowUp' ? items.length - 1 : 0);
    }
  });

  group.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault();
      close(true);
    }
  });

  menu.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement);
    const next = {
      ArrowUp: (index - 1 + items.length) % items.length,
      ArrowDown: (index + 1) % items.length,
      Home: 0,
      End: items.length - 1,
    };
    if (Object.hasOwn(next, event.key)) {
      event.preventDefault();
      items[next[event.key]].focus();
    }
    // Tab should resume the page order from the trigger in either direction.
    if (event.key === 'Tab') close(true);
  });

  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link) close(true);
  });

  group.addEventListener('focusout', (event) => {
    if (!group.contains(event.relatedTarget)) close();
  });

  document.addEventListener('click', (event) => {
    if (!group.contains(event.target)) close(menu.contains(document.activeElement));
  });

  group.append(menu);
  return close;
}

function createBoardNavigation(title, pages) {
  const group = element('nav', 'nav-group nav-group--board');
  group.setAttribute('aria-label', 'Board');
  const trigger = button('nav-action nav-action--board');
  trigger.dataset.cursor = 'navigation.board';
  trigger.append(element('span', 'board-title', title), icon('chevron'));
  const sideToggle = button('nav-action nav-action--sidebar');
  sideToggle.dataset.cursor = 'hero.board';
  sideToggle.setAttribute('aria-label', 'Open workspace sidebar');
  sideToggle.setAttribute('aria-controls', 'workspace-sidebar');
  sideToggle.setAttribute('aria-expanded', 'false');
  sideToggle.append(icon('panel'));
  const count = element('span', 'page-count', `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`);
  const bar = element('div', 'nav-bar');
  bar.append(sideToggle, trigger, count);
  group.append(bar);
  const closeMenu = createMenu(group, trigger, 'board-trigger', pages, 'Coming soon');
  function setSidebarOpen(open) {
    if (open) closeMenu();
    bar.hidden = open;
    sideToggle.setAttribute('aria-expanded', open);
  }
  return { group, sideToggle, setSidebarOpen };
}

function createResume({ label, icon: iconName, href, cursor }) {
  const wrapper = element('div', 'resume');
  const action = href ? element('a', 'nav-action') : button('nav-action nav-action--unavailable');
  action.append(icon(iconName), element('span', '', label));
  wrapper.append(action);
  if (href) {
    action.href = href;
    action.dataset.cursor = cursor;
  } else {
    const status = element('span', 'resume-status', 'Resume not configured');
    status.id = 'resume-status';
    action.setAttribute('aria-disabled', 'true');
    action.setAttribute('aria-describedby', status.id);
    wrapper.append(status);
  }
  return wrapper;
}

function createContactNavigation(initial, resume, contact) {
  const group = element('nav', 'nav-group nav-group--contact');
  group.setAttribute('aria-label', 'Profile and contact');
  const avatar = element('span', 'avatar', initial);
  avatar.setAttribute('aria-hidden', 'true');
  const trigger = button('nav-action nav-action--contact');
  trigger.dataset.cursor = 'navigation.contact';
  trigger.append(element('span', '', 'Contact'), icon('chevron'));
  const bar = element('div', 'nav-bar');
  bar.append(avatar, createResume(resume), trigger);
  group.append(bar);
  createMenu(group, trigger, 'contact-trigger', contact, 'Not configured');
  return group;
}

export function createNavigation(container, { title, initial, pages, resume, contact }) {
  const board = createBoardNavigation(title, pages);
  container.append(board.group, createContactNavigation(initial, resume, contact));
  return board;
}
