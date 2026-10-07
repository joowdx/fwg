// Fixed interface copy (labels, buttons). Editable content lives in D1 and is managed from /admin.
// A Greek version is a sibling `el.ts` with the same shape.
export const en = {
  lang: 'en',
  nav: {
    links: [
      { href: '/services', label: 'Services', icon: 'ph:broom-light' },
      { href: '/#about', label: 'About', icon: 'ph:users-three-light' },
      { href: '/testimonials', label: 'Reviews', icon: 'ph:chat-teardrop-text-light' },
      { href: '/blog', label: 'Blog', icon: 'ph:article-light' },
    ],
    home: 'Home',
    theme: 'Toggle dark mode',
  },
  cta: {
    book: 'Book a cleaning',
    bookShort: 'Book',
    whatsapp: 'WhatsApp us',
    viber: 'Viber',
    call: 'Call',
  },
  services: {
    pick: 'Book this',
    moreHint: 'Tap a service to book it.',
    all: 'All services',
    pageTitle: 'Services',
    details: 'Details',
  },
  reviews: {
    all: 'Read all reviews',
    pageTitle: 'Reviews',
  },
  blog: {
    title: 'Blog',
    sub: 'Cleaning tips, news and stories from the team.',
    empty: 'No posts yet. Check back soon.',
    read: 'Read',
    back: 'All posts',
    latest: 'From the blog',
  },
  booking: {
    selected: 'Selected',
    stepService: 'Choose a service',
    stepSend: 'Send it to us',
    clear: 'Clear selection',
    // Prefilled WhatsApp / Viber text. {service} is replaced with the chosen service.
    message: "Hi Filipino Workers, I'd like to book: {service}.",
    messageAny: "Hi Filipino Workers, I'd like to book a cleaning.",
  },
  notFound: {
    title: 'Page not found',
    body: 'The page you are looking for has moved or no longer exists.',
    home: 'Back to home',
  },
  footer: {
    rights: 'All rights reserved.',
  },
};

export type Copy = typeof en;
