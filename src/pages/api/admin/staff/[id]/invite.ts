import { handle, json, requireUser } from '../../../../../lib/api';
import { sendInvite } from '../../../../../lib/staff';

// Issues a fresh set-password link (invite or forgotten password) for an admin to share by WhatsApp.
export const POST = handle(async (ctx) => {
  requireUser(ctx, 'admin');
  return json(await sendInvite(ctx.params.id!));
});
