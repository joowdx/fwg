// Dates on the site and in the admin are shown in Athens time.
export const TIME_ZONE = 'Europe/Athens';

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TIME_ZONE });
