export const navigation = {
  title: "sushrut's board",
  initial: 'S',
  home: { label: 'Home', cursor: 'navigation.home', href: './' },
  pages: [
    { label: 'Work', cursor: 'navigation.work', href: '#selected-work' },
    { label: 'About', cursor: 'navigation.about', href: null },
    { label: 'Playground', cursor: 'playground.heading', href: '#playground' },
    { label: 'Doodle Wall', href: null },
  ],
  resume: { label: 'Resume', cursor: 'navigation.resume', icon: 'document', href: null },
  contact: [
    { label: 'Email', cursor: 'footer.email', icon: 'email', href: null },
    { label: 'LinkedIn', cursor: 'footer.linkedin', icon: 'linkedin', href: null },
  ],
};

export function isCurrentPage(href) {
  if (!href) return false;
  const page = new URL(href, location.href);
  const pathname = url => url.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  return page.origin === location.origin && pathname(page) === pathname(location)
    && (!page.search || page.search === location.search) && (!page.hash || page.hash === location.hash);
}
