// Public booking requests from the website form.
import { background, handle, HttpError, json, parseBody } from '../../lib/api';
import { createBooking, newRef, publicBookingSchema } from '../../lib/bookings';
import { pruneRateLimits, rateLimit } from '../../lib/rate-limit';
import { verifyTurnstile } from '../../lib/turnstile';

export const POST = handle(async (ctx) => {
  const ip = ctx.request.headers.get('CF-Connecting-IP');
  // Validate first, so fixing a typo in the form doesn't use up an attempt.
  const { turnstileToken, website, ...input } = await parseBody(ctx, publicBookingSchema);

  // Bots that fill the honeypot get a normal-looking reply so they have nothing to adapt to.
  if (website) return json({ ref: newRef() }, { status: 201 });
  // Turnstile runs before the D1 rate limiter so rejected bots cost no database writes.
  if (!(await verifyTurnstile(turnstileToken, 'booking', ip))) {
    throw new HttpError(403, 'Could not verify you are human. Please try again.');
  }
  if (!(await rateLimit(`booking:${ip ?? 'unknown'}`, 10, 60 * 60))) {
    throw new HttpError(429, 'Too many booking requests. Please call or message us instead.');
  }

  const booking = await createBooking(input, { source: 'website', actorId: null });
  await background(ctx, pruneRateLimits());
  return json({ ref: booking.ref }, { status: 201 });
});
