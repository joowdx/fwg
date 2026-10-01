// All visible copy. A Greek version is a sibling `el.ts` with the same shape.
export const en = {
  meta: {
    lang: 'en',
    title: 'Filipino Workers · Cleaning Services in Athens',
    description:
      'Home, office, Airbnb, yacht and after-construction cleaning across Athens. Trained, reliable team using eco-friendly products. Book online or message us on WhatsApp.',
  },
  nav: {
    links: [
      { href: '#services', label: 'Services' },
      { href: '#about', label: 'About' },
      { href: '#reviews', label: 'Reviews' },
      { href: '#faq', label: 'FAQ' },
    ],
    menu: 'Menu',
    close: 'Close',
    theme: 'Toggle dark mode',
  },
  cta: {
    book: 'Book a cleaning',
    whatsapp: 'WhatsApp us',
    viber: 'Viber',
    call: 'Call',
  },
  hero: {
    eyebrow: 'Cleaning services in Athens',
    title: 'A spotless space, without lifting a finger.',
    // Word from the title that bold layouts highlight.
    highlight: 'spotless',
    sub: 'Homes, offices, Airbnbs and yachts cleaned by a trained, reliable team that treats your space like its own.',
    imageAlt: 'Cleaner wiping a window with a microfibre cloth',
  },
  services: {
    title: 'Yes, we do it all.',
    sub: 'One team for every space, from a weekly home clean to a yacht before charter.',
    featured: [
      { key: 'home', title: 'House cleaning', body: 'Regular or one-off cleans with focus on kitchens, bathrooms and high-traffic areas.', image: '/images/home.webp', alt: 'Cleaner vacuuming a living room' },
      { key: 'office', title: 'Office cleaning', body: 'A clean, healthy workspace for your team and your visitors.', image: '/images/office.webp', alt: 'Bright open-plan office' },
      { key: 'construction', title: 'After construction', body: 'Dust, paint and debris removed so you can move in.', image: '/images/construction.webp', alt: 'Cleaner sweeping a freshly renovated room' },
      { key: 'yacht', title: 'Yacht cleaning', body: 'Interiors detailed and ready for guests on the water.', image: '/images/yacht.webp', alt: 'Polished wooden yacht interior' },
    ],
    pick: 'Book this',
    moreTitle: 'Also on the list',
    moreHint: 'Tap a service to book it.',
    more: [
      'Residential cleaning',
      'Commercial cleaning',
      'Deep and specialised cleaning',
      'Airbnb turnovers',
      'Move-in / move-out',
      'Sofa, bed and carpet',
      'Building stairs',
    ],
  },
  about: {
    title: 'Trusted hands for your home and business.',
    body: 'Filipino Workers is a cleaning team based in Athens. We are built on reliability, care and good teamwork, so you get the same quality every visit.',
    imageAlt: 'Cleaner mopping the floor of a classic living room',
    values: [
      { icon: 'ph:users-three-light', title: 'Trained team', body: 'Detail-oriented professionals who work together on every job.' },
      { icon: 'ph:leaf-light', title: 'Eco-friendly products', body: 'Safe for children, pets and a healthy home.' },
      { icon: 'ph:clock-light', title: 'On time, every time', body: 'We show up when we say and finish what we start.' },
    ],
  },
  reviews: {
    title: 'What our clients say',
    items: [
      { quote: 'Filipino Workers transformed my apartment. I was so impressed with their attention to detail. Highly recommend their cleaning services!', name: 'Maria K.', role: 'Athens' },
      { quote: 'Punctual, professional, and an amazing job. My office has never been cleaner.', name: 'Dimitris P.', role: 'Business owner' },
      { quote: 'By far the best cleaning service I have tried. Reliable, trustworthy, impeccable.', name: 'Eleni S.', role: 'Homeowner' },
    ],
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      { q: 'What areas do you serve?', a: 'We serve Athens and the surrounding areas. If you are unsure whether we cover your neighbourhood, send us a message.' },
      { q: 'Are your cleaning products eco-friendly?', a: 'Yes. We use eco-friendly products that are safe for your family, your pets and your surfaces.' },
      { q: 'How can I schedule a service?', a: 'Pick a time on our booking calendar, or message us on WhatsApp or Viber. You can also call us directly.' },
      { q: 'Do you do one-off deep cleans?', a: 'Yes. We do one-off deep cleans, move-in and move-out cleans, and after-construction cleans, as well as regular visits.' },
    ],
  },
  booking: {
    eyebrow: 'Booking',
    title: 'Pick a time that suits you.',
    sub: 'Choose a slot and we will confirm the details with you before the visit.',
    open: 'Open booking page',
    selected: 'Selected',
    stepService: 'Choose a service',
    stepSend: 'Send it to us',
    clear: 'Clear selection',
    selectedNote: 'Add it to the booking notes so we come prepared.',
    // Prefilled WhatsApp / Viber text. {service} is replaced with the chosen service.
    message: "Hi Filipino Workers, I'd like to book: {service}.",
    messageAny: "Hi Filipino Workers, I'd like to book a cleaning.",
    fallbackTitle: 'Tell us what you need.',
    fallbackSub: 'Send us the date, area and type of cleaning, and we will confirm a time with you.',
  },
  contact: {
    title: 'Ready for a cleaner space?',
    sub: 'Message us for a free quote on WhatsApp or Viber, or give us a call.',
  },
  footer: {
    rights: 'All rights reserved.',
  },
};

export type Copy = typeof en;
