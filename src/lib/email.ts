// Outgoing transactional email through Cloudflare Email Sending. Local dev simulates delivery and logs instead.
import { env } from 'cloudflare:workers';

export interface Mail {
  to: string | string[];
  subject: string;
  text: string;
  replyTo?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Plain text is the source of truth; the HTML part is the same text with links made clickable.
const toHtml = (text: string) =>
  `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#171717">${esc(text)
    .replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}">${u}</a>`)
    .replace(/\n/g, '<br>')}</div>`;

// Resolves to whether the message was accepted for delivery; it never throws.
export async function sendEmail(mail: Mail): Promise<boolean> {
  try {
    await env.EMAIL.send({
      from: { email: env.MAIL_FROM, name: 'Filipino Workers' },
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: toHtml(mail.text),
      ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
    });
    return true;
  } catch (err) {
    // Email is a notification, never the record: log and carry on so the booking or invite still succeeds.
    console.error(JSON.stringify({ msg: 'email send failed', subject: mail.subject, error: String(err) }));
    return false;
  }
}
