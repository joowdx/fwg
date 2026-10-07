import { handle, json, requireUser } from '../../../../../lib/api';
import { sendInvite } from '../../../../../lib/staff';

// Re-sends the set-password link. The link is also returned so an admin can share it by WhatsApp,
// which matters most when `emailed` is false.
export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await sendInvite(ctx.params.id!));
});
