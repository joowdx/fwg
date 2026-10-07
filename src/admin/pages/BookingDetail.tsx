import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { BookingFields, type BookingDraft } from '@/admin/components/BookingFields';
import { StaffDot, StatusBadge } from '@/admin/components/StatusBadge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/admin/components/ui/alert-dialog';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { Checkbox } from '@/admin/components/ui/checkbox';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Textarea } from '@/admin/components/ui/textarea';
import { api, ApiError, errorText } from '@/admin/lib/api';
import { fmtDate, fmtDateTime, fromLocalInput, telHref, toLocalInput, waHref } from '@/admin/lib/format';
import { useServices, useStaff } from '@/admin/lib/queries';
import { TIME_WINDOWS, type Booking, type BookingEvent, type Status } from '@/admin/lib/types';

type Detail = Booking & { events: BookingEvent[] };

const WINDOW_START: Record<Booking['timeWindow'], string> = { morning: '09:00', afternoon: '13:00', evening: '17:00', flexible: '09:00' };

// A sensible first slot: the requested day at the start of the requested window, for the service's usual length.
function suggestSlot(b: Booking, durationMin: number) {
  const start = new Date(`${b.preferredDate}T${WINDOW_START[b.timeWindow]}`);
  return { start: toLocalInput(start.toISOString()), end: toLocalInput(new Date(start.getTime() + durationMin * 60_000).toISOString()) };
}

const addMinutes = (local: string, min: number) => (local ? toLocalInput(new Date(new Date(local).getTime() + min * 60_000).toISOString()) : '');

export default function BookingDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data: b, isPending, error } = useQuery({ queryKey: ['bookings', 'detail', id], queryFn: () => api<Detail>(`/admin/bookings/${id}`) });
  const { data: team = [] } = useStaff();
  const { data: services = [], isFetched: servicesReady } = useServices();

  const [slot, setSlot] = useState({ start: '', end: '' });
  const [staffIds, setStaffIds] = useState<string[]>([]);
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  // A save that clashed with another booking for the same staff, waiting for the admin to confirm it.
  const [clash, setClash] = useState<{ patch: Record<string, unknown>; message: string } | null>(null);

  const seedSlot = (b: Booking) => {
    const duration = services.find((s) => s.id === b.serviceId)?.durationMin ?? 180;
    setSlot(b.scheduledStart ? { start: toLocalInput(b.scheduledStart), end: toLocalInput(b.scheduledEnd) } : suggestSlot(b, duration));
  };
  const seedDraft = (b: Booking) =>
    setDraft({ serviceId: b.serviceId, preferredDate: b.preferredDate, timeWindow: b.timeWindow, customerName: b.customerName, customerPhone: b.customerPhone, customerEmail: b.customerEmail ?? '', address: b.address, area: b.area ?? '', notes: b.notes ?? '' });

  // Seed the forms once per booking. Background refetches must not wipe edits in progress.
  const seeded = useRef<string | null>(null);
  useEffect(() => {
    if (!b || !servicesReady || seeded.current === b.id) return;
    seeded.current = b.id;
    seedSlot(b);
    setStaffIds(b.staffIds);
    seedDraft(b);
    setAdminNotes(b.adminNotes ?? '');
  }, [b, servicesReady]);

  const save = useMutation({
    mutationFn: (patch: Record<string, unknown>) => api<Booking>(`/admin/bookings/${id}`, { method: 'PATCH', body: patch }),
    onSuccess: (row, patch) => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      // Refresh only the parts this save touched, from what the server stored.
      if ('scheduledStart' in patch) seedSlot(row);
      if ('staffIds' in patch) setStaffIds(row.staffIds);
      if ('customerName' in patch) seedDraft(row);
      if ('adminNotes' in patch) setAdminNotes(row.adminNotes ?? '');
      toast.success(patch.status === 'confirmed' && b?.status !== 'confirmed' ? `Confirmed${b?.customerEmail ? ' and emailed the customer' : ''}` : 'Saved');
    },
    onError: (e, patch) => {
      if (e instanceof ApiError && e.status === 409 && !patch.allowOverlap) setClash({ patch, message: e.message });
      else toast.error(errorText(e));
    },
  });

  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (error || !b) return <p className="text-destructive">{errorText(error)}</p>;

  const schedule = { scheduledStart: fromLocalInput(slot.start), scheduledEnd: fromLocalInput(slot.end), staffIds };
  const setStatus = (status: Status) => save.mutate(status === 'confirmed' ? { ...schedule, status } : { status });
  const scheduleDirty = toLocalInput(b.scheduledStart) !== slot.start || toLocalInput(b.scheduledEnd) !== slot.end || staffIds.join() !== b.staffIds.join();
  const active = team.filter((t) => t.active || b.staffIds.includes(t.id));

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/bookings" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Bookings</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight">{b.customerName}</h1>
            <StatusBadge status={b.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {b.ref} · {b.serviceName ?? 'Service not specified'} · asked for {fmtDate(b.preferredDate)}, {TIME_WINDOWS[b.timeWindow].toLowerCase()} · via {b.source}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {b.status === 'pending' && <Button onClick={() => setStatus('confirmed')} disabled={save.isPending}>Confirm booking</Button>}
          {b.status === 'confirmed' && <Button onClick={() => setStatus('completed')} disabled={save.isPending}>Mark completed</Button>}
          {(b.status === 'cancelled' || b.status === 'completed') && <Button variant="outline" onClick={() => setStatus('pending')} disabled={save.isPending}>Reopen</Button>}
          {(b.status === 'pending' || b.status === 'confirmed') && (
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="outline">Cancel booking</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel {b.ref}?</AlertDialogTitle>
                  <AlertDialogDescription>The customer is not emailed automatically. Let them know by phone or WhatsApp.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={() => setStatus('cancelled')}>Cancel booking</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="grid min-w-0 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Schedule and team</CardTitle>
              <CardDescription>{b.status === 'pending' ? 'Pick the exact time and who goes, then confirm.' : 'Changing the time of a confirmed booking emails the customer.'}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="start">Start</Label>
                  <Input id="start" type="datetime-local" value={slot.start} onChange={(e) => {
                    const len = slot.start && slot.end ? new Date(slot.end).getTime() - new Date(slot.start).getTime() : 180 * 60_000;
                    setSlot({ start: e.target.value, end: addMinutes(e.target.value, len / 60_000) });
                  }} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="end">End</Label>
                  <Input id="end" type="datetime-local" value={slot.end} onChange={(e) => setSlot({ ...slot, end: e.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {[2, 3, 4, 6, 8].map((h) => (
                  <Button key={h} type="button" size="sm" variant="outline" onClick={() => setSlot({ ...slot, end: addMinutes(slot.start, h * 60) })}>{h} h</Button>
                ))}
              </div>
              <fieldset className="grid min-w-0 gap-2 border-0 p-0">
                <legend className="text-sm font-medium">Team</legend>
                {active.length === 0 && <p className="text-sm text-muted-foreground">No team members yet. <Link to="/staff" className="underline">Invite someone</Link>.</p>}
                <div className="grid gap-2 sm:grid-cols-2">
                  {active.map((t) => (
                    <label key={t.id} className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-[button[data-state=checked]]:border-foreground">
                      <Checkbox checked={staffIds.includes(t.id)} onCheckedChange={(c) => setStaffIds(c ? [...staffIds, t.id] : staffIds.filter((s) => s !== t.id))} />
                      <StaffDot color={t.color} />
                      <span className="text-sm">{t.name}</span>
                      {!t.active && <span className="text-xs text-muted-foreground">(inactive)</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex gap-2">
                <Button onClick={() => save.mutate(schedule)} disabled={!scheduleDirty || save.isPending} variant={b.status === 'pending' ? 'outline' : 'default'}>Save schedule</Button>
                {b.scheduledStart && b.status === 'pending' && (
                  <Button variant="ghost" onClick={() => save.mutate({ scheduledStart: null, scheduledEnd: null })}>Clear time</Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer and request</CardTitle>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button asChild size="sm" variant="outline"><a href={telHref(b.customerPhone)}><Phone /> {b.customerPhone}</a></Button>
                <Button asChild size="sm" variant="outline"><a href={waHref(b.customerPhone)} target="_blank" rel="noopener"><MessageCircle /> WhatsApp</a></Button>
                {b.customerEmail && <Button asChild size="sm" variant="outline"><a href={`mailto:${b.customerEmail}`}><Mail /> {b.customerEmail}</a></Button>}
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              {draft && <BookingFields value={draft} onChange={setDraft} errors={save.error instanceof ApiError ? save.error.fields : undefined} />}
              <Button className="justify-self-start" variant="outline" disabled={save.isPending} onClick={() => draft && save.mutate(draft)}>Save details</Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><CardTitle>Internal notes</CardTitle><CardDescription>Only admins see these.</CardDescription></CardHeader>
            <CardContent className="grid gap-3">
              <Label htmlFor="admin-notes" className="sr-only">Internal notes</Label>
              <Textarea id="admin-notes" rows={4} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} />
              <Button size="sm" variant="outline" className="justify-self-start" disabled={adminNotes === (b.adminNotes ?? '') || save.isPending} onClick={() => save.mutate({ adminNotes })}>Save notes</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Activity</CardTitle></CardHeader>
            <CardContent>
              <ol className="grid gap-3 text-sm">
                {b.events.map((e) => (
                  <li key={e.id} className="border-l-2 pl-3">
                    <p>{describe(e, team)}</p>
                    <p className="text-xs text-muted-foreground">{e.actorName ?? 'Website'} · {fmtDateTime(e.createdAt)}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={!!clash} onOpenChange={(o) => !o && setClash(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Double booking</AlertDialogTitle>
            <AlertDialogDescription>{clash?.message}. Save anyway?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction onClick={() => clash && save.mutate({ ...clash.patch, allowOverlap: true })}>Save anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function describe(e: BookingEvent, team: { id: string; name: string }[]) {
  const d = (e.data ?? {}) as Record<string, any>;
  const name = (id: string) => team.find((t) => t.id === id)?.name ?? 'someone';
  switch (e.type) {
    case 'created': return `Request received (${d.source ?? 'website'})`;
    case 'status': return `Status ${d.from} → ${d.to}`;
    case 'scheduled': return d.start ? `Scheduled for ${fmtDateTime(d.start)}` : 'Time cleared';
    case 'assigned': return [d.added?.length && `Assigned ${d.added.map(name).join(', ')}`, d.removed?.length && `Removed ${d.removed.map(name).join(', ')}`].filter(Boolean).join('; ');
    case 'edited': return `Edited ${(d.fields ?? []).join(', ')}`;
    default: return e.type;
  }
}
