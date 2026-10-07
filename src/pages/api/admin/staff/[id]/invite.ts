import { handle, json, requireUser } from '../../../../../lib/api';
import { sendInvite } from '../../../../../lib/staff';

// Re-sends the set-password link. The link is also returned so an admin can share it by WhatsApp.
export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json({ link: await sendInvite(ctx.params.id!) });
});
