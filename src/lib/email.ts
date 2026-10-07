// Outgoing email. Replaced with Cloudflare Email Sending in the bookings step; logs for now.
export interface Mail {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(mail: Mail) {
  console.log(JSON.stringify({ msg: 'email', to: mail.to, subject: mail.subject, text: mail.text }));
}
