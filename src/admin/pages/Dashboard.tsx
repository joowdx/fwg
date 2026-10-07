import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { NewBookingDialog } from '@/admin/components/NewBookingDialog';
import { PageHeader } from '@/admin/components/Shell';
import { StaffDot, StatusBadge } from '@/admin/components/StatusBadge';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { api, qs } from '@/admin/lib/api';
import { athensYmd, fmtDate, fmtTime } from '@/admin/lib/format';
import { useStaff } from '@/admin/lib/queries';
import { TIME_WINDOWS, type Booking } from '@/admin/lib/types';

const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export default function Dashboard() {
  const today = startOfDay();
  const { data: team = [] } = useStaff();
  const byId = new Map(team.map((t) => [t.id, t]));
  const pending = useQuery({ queryKey: ['bookings', 'pending'], queryFn: () => api<Booking[]>(`/admin/bookings${qs({ status: 'pending', limit: 500 })}`) });
  const week = useQuery({
    queryKey: ['bookings', 'week', today.toISOString()],
    queryFn: () => api<Booking[]>(`/admin/bookings${qs({ status: 'confirmed,completed', from: today.toISOString(), to: addDays(today, 7).toISOString(), limit: 500 })}`),
  });
  const todays = week.data?.filter((b) => b.scheduledStart && new Date(b.scheduledStart) < addDays(today, 1)) ?? [];
  const later = week.data?.filter((b) => !todays.includes(b)) ?? [];

  const Row = ({ b, showDay }: { b: Booking; showDay?: boolean }) => (
    <Link to={`/bookings/${b.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-accent">
      <div className="w-24 shrink-0 text-sm">
        {b.scheduledStart ? <>{showDay && <div className="text-muted-foreground">{fmtDate(athensYmd(b.scheduledStart))}</div>}{fmtTime(b.scheduledStart)}</> : <span className="text-muted-foreground">{fmtDate(b.preferredDate)}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{b.customerName}</div>
        <div className="truncate text-sm text-muted-foreground">{b.serviceName ?? 'Cleaning'}{b.area ? ` · ${b.area}` : ''}{!b.scheduledStart ? ` · ${TIME_WINDOWS[b.timeWindow]}` : ''}</div>
      </div>
      <div className="hidden gap-1 sm:flex">{b.staffIds.map((id) => <StaffDot key={id} color={byId.get(id)?.color} />)}</div>
      <StatusBadge status={b.status} />
    </Link>
  );

  return (
    <>
      <PageHeader title="Dashboard"><NewBookingDialog /></PageHeader>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:row-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>New requests {pending.data && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{pending.data.length}</span>}</CardTitle>
            <Button asChild variant="ghost" size="sm"><Link to="/bookings?status=pending">All <ArrowRight /></Link></Button>
          </CardHeader>
          <CardContent>
            {pending.data?.length === 0 && <p className="text-sm text-muted-foreground">Nothing waiting. Nice.</p>}
            <div className="grid">{pending.data?.slice(0, 12).map((b) => <Row key={b.id} b={b} />)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Today</CardTitle></CardHeader>
          <CardContent>
            {week.data && todays.length === 0 && <p className="text-sm text-muted-foreground">No jobs today.</p>}
            <div className="grid">{todays.map((b) => <Row key={b.id} b={b} />)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Next 7 days</CardTitle>
            <Button asChild variant="ghost" size="sm"><Link to="/calendar">Calendar <ArrowRight /></Link></Button>
          </CardHeader>
          <CardContent>
            {week.data && later.length === 0 && <p className="text-sm text-muted-foreground">Nothing scheduled yet.</p>}
            <div className="grid">{later.map((b) => <Row key={b.id} b={b} showDay />)}</div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
