import type { DatesSetArg, EventChangeArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/admin/components/Shell';
import { StaffDot } from '@/admin/components/StatusBadge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/admin/components/ui/alert-dialog';
import { Label } from '@/admin/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/admin/components/ui/select';
import { Switch } from '@/admin/components/ui/switch';
import { api, ApiError, errorText, qs } from '@/admin/lib/api';
import { useStaff } from '@/admin/lib/queries';
import type { Booking, StaffMember } from '@/admin/lib/types';

const UNASSIGNED = '#d4d4d4';

type Move = { id: string; start: Date; end: Date; allowOverlap?: boolean };

function toEvent(b: Booking, team: Map<string, StaffMember>): EventInput {
  const color = team.get(b.staffIds[0])?.color ?? UNASSIGNED;
  const names = b.staffIds.map((id) => team.get(id)?.name.split(' ')[0]).filter(Boolean).join(', ');
  const title = `${b.customerName}${b.area ? ` · ${b.area}` : ''}${names ? ` (${names})` : ''}`;
  const base = { id: b.id, title, extendedProps: { booking: b }, classNames: [`fw-${b.status}`] };
  if (b.scheduledStart) {
    return { ...base, start: b.scheduledStart, end: b.scheduledEnd ?? undefined, backgroundColor: color, borderColor: color };
  }
  // Unscheduled requests sit in the all-day row of the preferred day; drag one into a time slot to schedule it.
  return { ...base, title: `Request: ${title}`, start: b.preferredDate, allDay: true, backgroundColor: 'transparent', borderColor: '#f59e0b', textColor: 'inherit' };
}

export default function Calendar() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [staff, setStaff] = useState('any');
  const [showDone, setShowDone] = useState(false);
  const { data: team = [] } = useStaff();
  const teamById = useMemo(() => new Map(team.map((t) => [t.id, t])), [team]);

  const status = showDone ? 'pending,confirmed,completed' : 'pending,confirmed';
  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', 'calendar', range, staff, status],
    queryFn: () => api<Booking[]>(`/admin/bookings${qs({ ...range, status, staff: staff === 'any' ? undefined : staff, limit: 500 })}`),
    enabled: !!range,
    placeholderData: keepPreviousData,
  });
  const events = useMemo(() => bookings.map((b) => toEvent(b, teamById)), [bookings, teamById]);

  // A drop that double-books someone, held until the admin confirms or declines it.
  // The ref is the source of truth: the dialog's action and its close both fire on one click.
  const [clash, setClashState] = useState<{ arg: EventChangeArg; move: Move; message: string } | null>(null);
  const clashRef = useRef(clash);
  const setClash = (c: typeof clash) => { clashRef.current = c; setClashState(c); };

  const move = useMutation({
    mutationFn: ({ id, start, end, allowOverlap }: Move) =>
      api<Booking>(`/admin/bookings/${id}`, { method: 'PATCH', body: { scheduledStart: start.toISOString(), scheduledEnd: end.toISOString(), allowOverlap } }),
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      toast.success(b.status === 'confirmed' ? `${b.ref} moved. The customer was emailed the new time.` : `${b.ref} scheduled`);
    },
  });

  const onChange = (arg: EventChangeArg) => {
    const { event } = arg;
    if (event.allDay || !event.start) return arg.revert(); // only timed slots are meaningful
    const end = event.end ?? new Date(event.start.getTime() + 3 * 3600_000);
    const m = { id: event.id, start: event.start, end };
    move.mutate(m, {
      onError: (e) => {
        if (e instanceof ApiError && e.status === 409) return setClash({ arg, move: m, message: e.message });
        arg.revert();
        toast.error(errorText(e));
      },
    });
  };
  const resolveClash = (confirmed: boolean) => {
    const pending = clashRef.current;
    if (!pending) return;
    const { arg, move: m } = pending;
    setClash(null);
    if (!confirmed) return arg.revert();
    move.mutate({ ...m, allowOverlap: true }, { onError: (e) => { arg.revert(); toast.error(errorText(e)); } });
  };

  return (
    <>
      <PageHeader title="Calendar">
        <Select value={staff} onValueChange={setStaff}>
          <SelectTrigger className="w-44" aria-label="Filter by staff"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Everyone</SelectItem>
            <SelectItem value="none">Unassigned</SelectItem>
            {team.filter((t) => t.active).map((t) => (
              <SelectItem key={t.id} value={t.id}><StaffDot color={t.color} /> {t.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label className="flex items-center gap-2 text-sm font-normal"><Switch checked={showDone} onCheckedChange={setShowDone} /> Completed</Label>
      </PageHeader>
      <div className="fw-calendar rounded-xl border bg-card p-2 md:p-4">
        <FullCalendar
          plugins={[timeGridPlugin, dayGridPlugin, listPlugin, interactionPlugin]}
          initialView={matchMedia('(max-width: 767px)').matches ? 'listWeek' : 'timeGridWeek'}
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'timeGridDay,timeGridWeek,dayGridMonth,listWeek' }}
          buttonText={{ today: 'Today', day: 'Day', week: 'Week', month: 'Month', list: 'List' }}
          firstDay={1}
          slotMinTime="07:00:00"
          slotMaxTime="22:00:00"
          slotDuration="00:30:00"
          nowIndicator
          allDayText="Requests"
          height="auto"
          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          editable
          eventDurationEditable
          events={events}
          datesSet={(arg: DatesSetArg) => setRange({ from: arg.start.toISOString(), to: arg.end.toISOString() })}
          eventClick={(arg) => { arg.jsEvent.preventDefault(); navigate(`/bookings/${arg.event.id}`); }}
          eventDrop={onChange}
          eventResize={onChange}
        />
      </div>
      <AlertDialog open={!!clash} onOpenChange={(o) => !o && resolveClash(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Double booking</AlertDialogTitle>
            <AlertDialogDescription>{clash?.message}. Move it anyway?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Put it back</AlertDialogCancel>
            <AlertDialogAction onClick={() => resolveClash(true)}>Move anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p className="mt-3 text-sm text-muted-foreground">Drag a request from the top row into a time slot to schedule it, or drag a booking to move it. Click one to open it.</p>
    </>
  );
}
