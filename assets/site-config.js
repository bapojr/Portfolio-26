export const navigation = {
  title: "sushrut's board",
  initial: 'S',
  home: { label: 'Home', href: './' },
  pages: [
    { label: 'Work', href: '#selected-work' },
    { label: 'About', href: null },
    { label: 'Playground', href: '#playground' },
    { label: 'Doodle Wall', href: null },
  ],
  resume: { label: 'Resume', icon: 'document', href: null },
  contact: [
    { label: 'Email', icon: 'email', href: null },
    { label: 'LinkedIn', icon: 'linkedin', href: null },
  ],
};

export function isCurrentPage(href) {
  if (!href) return false;
  const page = new URL(href, location.href);
  const pathname = url => url.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  return page.origin === location.origin && pathname(page) === pathname(location)
    && (!page.search || page.search === location.search) && (!page.hash || page.hash === location.hash);
}
