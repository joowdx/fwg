import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/admin/components/Shell';
import { StatusBadge } from '@/admin/components/StatusBadge';
import { Card, CardContent } from '@/admin/components/ui/card';
import { api, qs } from '@/admin/lib/api';
import type { Me } from '@/admin/lib/auth-client';
import { fmtTime } from '@/admin/lib/format';
import type { Booking } from '@/admin/lib/types';

const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA');
const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toLocaleDateString('en-CA');
  const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString('en-CA');
  const key = dayKey(iso);
  const name = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return key === today ? `Today · ${name}` : key === tomorrow ? `Tomorrow · ${name}` : name;
};

// Staff agenda: their confirmed jobs from today for the next four weeks, grouped by day.
export default function MySchedule({ me }: { me: Me }) {
  const from = new Date(new Date().setHours(0, 0, 0, 0));
  const to = new Date(from.getTime() + 28 * 864e5);
  const { data, isPending } = useQuery({
    queryKey: ['jobs', 'mine', from.toISOString()],
    queryFn: () => api<Booking[]>(`/me/jobs${qs({ status: 'confirmed,completed', from: from.toISOString(), to: to.toISOString(), limit: 500 })}`),
  });
  const jobs = (data ?? []).filter((b) => b.scheduledStart);
  const days = [...new Set(jobs.map((b) => dayKey(b.scheduledStart!)))];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={`Hi ${me.name.split(' ')[0]}`} />
      {isPending && <p className="text-muted-foreground">Loading…</p>}
      {data && jobs.length === 0 && <p className="text-muted-foreground">No jobs assigned to you in the next four weeks.</p>}
      <div className="grid gap-8">
        {days.map((day) => {
          const list = jobs.filter((b) => dayKey(b.scheduledStart!) === day);
          return (
            <section key={day}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{dayLabel(list[0].scheduledStart!)}</h2>
              <div className="grid gap-3">
                {list.map((b) => (
                  <Link key={b.id} to={`/jobs/${b.id}`}>
                    <Card className="transition-colors hover:bg-accent">
                      <CardContent className="flex items-start gap-4">
                        <div className="w-14 shrink-0 text-lg font-semibold tabular-nums">{fmtTime(b.scheduledStart!)}</div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium">{b.serviceName ?? 'Cleaning'} · {b.customerName}</div>
                          <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" /><span className="truncate">{b.address}{b.area ? `, ${b.area}` : ''}</span></div>
                        </div>
                        {b.status === 'completed' && <StatusBadge status={b.status} />}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
