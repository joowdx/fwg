import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, MoreHorizontal, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/admin/components/Shell';
import { StaffDot } from '@/admin/components/StatusBadge';
import { Badge } from '@/admin/components/ui/badge';
import { Button } from '@/admin/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/admin/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/admin/components/ui/dropdown-menu';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/admin/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/admin/components/ui/table';
import { api, errorText } from '@/admin/lib/api';
import type { Me } from '@/admin/lib/auth-client';
import { useStaff } from '@/admin/lib/queries';
import type { StaffMember } from '@/admin/lib/types';

const COLORS = ['#c6f432', '#60a5fa', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#22d3ee'];
const COLOR_NAMES: Record<string, string> = {
  '#c6f432': 'Lime', '#60a5fa': 'Blue', '#f472b6': 'Pink', '#fbbf24': 'Amber',
  '#34d399': 'Green', '#a78bfa': 'Purple', '#fb923c': 'Orange', '#22d3ee': 'Cyan',
};

type Editing = { mode: 'new' } | { mode: 'edit'; member: StaffMember } | null;

export default function Staff({ me }: { me: Me }) {
  const { data: team = [], isPending } = useStaff();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Editing>(null);
  const [invite, setInvite] = useState<{ link: string; emailed: boolean } | null>(null);
  const done = (msg: string) => { qc.invalidateQueries({ queryKey: ['staff'] }); toast.success(msg); };

  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<StaffMember> }) => api(`/admin/staff/${id}`, { method: 'PATCH', body }),
    onSuccess: () => done('Saved'),
    onError: (e) => toast.error(errorText(e)),
  });
  const resend = useMutation({
    mutationFn: (id: string) => api<{ link: string; emailed: boolean }>(`/admin/staff/${id}/invite`, { method: 'POST' }),
    onSuccess: (r) => {
      setInvite(r);
      qc.invalidateQueries({ queryKey: ['staff'] });
      if (r.emailed) toast.success('Invite emailed');
      else toast.error('Email failed — copy the link');
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <>
      <PageHeader title="Team"><Button onClick={() => setEditing({ mode: 'new' })}><UserPlus /> Invite</Button></PageHeader>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead className="hidden sm:table-cell">Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">Loading…</TableCell></TableRow>}
            {team.map((t) => (
              <TableRow key={t.id} className={t.active ? '' : 'opacity-60'}>
                <TableCell>
                  <div className="flex items-center gap-2 font-medium"><StaffDot color={t.color} />{t.name}</div>
                  <div className="mt-1 flex gap-1">
                    {!t.active && <Badge variant="outline">Deactivated</Badge>}
                    {t.active && !t.hasPassword && <Badge variant="secondary">Invite pending</Badge>}
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{t.email}</TableCell>
                <TableCell className="hidden sm:table-cell">{t.phone ?? '—'}</TableCell>
                <TableCell className="capitalize">{t.role}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${t.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditing({ mode: 'edit', member: t })}>Edit</DropdownMenuItem>
                      {t.active && <DropdownMenuItem onSelect={() => resend.mutate(t.id)}>{t.hasPassword ? 'Send password reset' : 'Resend invite'}</DropdownMenuItem>}
                      {t.id !== me.id && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => patch.mutate({ id: t.id, body: { active: !t.active } })} variant={t.active ? 'destructive' : 'default'}>
                            {t.active ? 'Deactivate' : 'Reactivate'}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Deactivated members are signed out and can't sign in. Their past jobs stay on record.</p>

      {editing && <MemberDialog editing={editing} me={me} onClose={() => setEditing(null)} onSaved={(r) => { setEditing(null); qc.invalidateQueries({ queryKey: ['staff'] }); if (r) setInvite(r); }} />}

      <Dialog open={!!invite} onOpenChange={(o) => !o && setInvite(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{invite?.emailed === false ? 'Email failed' : 'Invite sent'}</DialogTitle>
            <DialogDescription>
              {invite?.emailed === false ? 'The email did not go out. Copy the link and send it by WhatsApp.' : 'We emailed the link. You can also send it by WhatsApp.'} It works for 3 days.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Label htmlFor="invite-link" className="sr-only">Invite link</Label>
            <Input id="invite-link" readOnly value={invite?.link ?? ''} onFocus={(e) => e.target.select()} />
            <Button variant="outline" size="icon" aria-label="Copy link" onClick={() => { navigator.clipboard.writeText(invite!.link); toast.success('Copied'); }}><Copy /></Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MemberDialog({ editing, me, onClose, onSaved }: { editing: NonNullable<Editing>; me: Me; onClose: () => void; onSaved: (invite?: { link: string; emailed: boolean }) => void }) {
  const m = editing.mode === 'edit' ? editing.member : null;
  const [color, setColor] = useState(m?.color ?? COLORS[1]);
  const [role, setRole] = useState<'admin' | 'staff'>(m?.role ?? 'staff');
  const save = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      if (!m) {
        // The server emails the invite and returns the link so it can also go out by WhatsApp.
        const created = await api<StaffMember & { inviteLink: string; emailed: boolean }>('/admin/staff', { body });
        return { link: created.inviteLink, emailed: created.emailed };
      }
      await api(`/admin/staff/${m.id}`, { method: 'PATCH', body });
      return undefined;
    },
    onSuccess: (r) => {
      if (!r) toast.success('Saved');
      else if (r.emailed) toast.success('Invite emailed');
      else toast.error('Email failed — copy the link');
      onSaved(r);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { name: f.get('name'), phone: f.get('phone') || null, color, role };
    if (!m) body.email = f.get('email');
    save.mutate(body);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m ? `Edit ${m.name}` : 'Invite a team member'}</DialogTitle>
          {!m && <DialogDescription>They get an email with a link to set their password.</DialogDescription>}
        </DialogHeader>
        <form id="member" onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5"><Label htmlFor="m-name">Name</Label><Input id="m-name" name="name" required minLength={2} defaultValue={m?.name} /></div>
          {!m && <div className="grid gap-1.5"><Label htmlFor="m-email">Email</Label><Input id="m-email" name="email" type="email" required /></div>}
          <div className="grid gap-1.5"><Label htmlFor="m-phone">Phone</Label><Input id="m-phone" name="phone" type="tel" defaultValue={m?.phone ?? ''} /></div>
          <div className="grid gap-1.5">
            <Label htmlFor="m-role">Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as 'admin' | 'staff')} disabled={m?.id === me.id}>
              <SelectTrigger id="m-role" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="staff">Staff: sees their own jobs</SelectItem>
                <SelectItem value="admin">Admin: manages everything</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <fieldset className="grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="text-sm font-medium">Calendar colour</legend>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button key={c} type="button" aria-label={COLOR_NAMES[c] ?? 'Colour'} aria-pressed={color === c} onClick={() => setColor(c)}
                  className="size-8 rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground" style={{ background: c }} />
              ))}
            </div>
          </fieldset>
        </form>
        <DialogFooter>
          <Button type="submit" form="member" disabled={save.isPending}>{save.isPending ? 'Saving…' : m ? 'Save' : 'Send invite'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
