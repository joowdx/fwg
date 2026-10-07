// Fixed interface copy (labels, buttons). Editable content lives in D1 and is managed from /admin.
// A Greek version is a sibling `el.ts` with the same shape.
export const en = {
  lang: 'en',
  nav: {
    links: [
      { href: '/', label: 'Home', icon: 'ph:house-light' },
      { href: '/services', label: 'Services', icon: 'ph:broom-light' },
      { href: '/about', label: 'About', icon: 'ph:users-three-light' },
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
    showcase: 'Our work',
    close: 'Close',
    prev: 'Previous photo',
    next: 'Next photo',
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
  pager: {
    label: 'Pages',
    prev: 'Previous',
    next: 'Next',
    page: 'Page',
  },
  booking: {
    stepService: 'Choose a service',
    stepWhen: 'Pick a day',
    stepDetails: 'Your details',
    date: 'Preferred date',
    timeWindow: 'Time of day',
    name: 'Full name',
    phone: 'Phone',
    email: 'Email (optional)',
    area: 'Area',
    address: 'Address',
    notes: 'Notes (optional)',
    notesHint: 'Size of the place, pets, access instructions…',
    submit: 'Request booking',
    sending: 'Sending…',
    verify: 'Please complete the check above the button.',
    failed: 'Something went wrong. Please try again, or message us below.',
    orMessage: 'Prefer to talk? Message or call us instead.',
    thanksTitle: 'Request received',
    thanksBody: 'We will contact you shortly to confirm the exact time. Keep this reference in case you need to reach us:',
    thanksHome: 'Back to home',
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
