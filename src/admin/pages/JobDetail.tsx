import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Map, MessageCircle, Phone } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { StatusBadge } from '@/admin/components/StatusBadge';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { api, errorText } from '@/admin/lib/api';
import { fmtDateTime, fmtTime, telHref, waHref } from '@/admin/lib/format';
import type { Booking } from '@/admin/lib/types';

export default function JobDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data: job, isPending, error } = useQuery({ queryKey: ['jobs', id], queryFn: () => api<Booking>(`/me/jobs/${id}`) });
  const complete = useMutation({
    mutationFn: () => api<Booking>(`/me/jobs/${id}/complete`, { method: 'POST' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['jobs'] }); toast.success('Marked as completed. Thank you!'); },
    onError: (e) => toast.error(errorText(e)),
  });

  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (error || !job) return <p className="text-destructive">{errorText(error)}</p>;
  const address = `${job.address}${job.area ? `, ${job.area}` : ''}`;

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> My jobs</Link>
      <div className="mb-6 flex items-center gap-3">
        <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight">{job.serviceName ?? 'Cleaning'}</h1>
        <StatusBadge status={job.status} />
      </div>
      <Card className="mb-4">
        <CardHeader><CardTitle>{job.scheduledStart ? `${fmtDateTime(job.scheduledStart)}${job.scheduledEnd ? ` – ${fmtTime(job.scheduledEnd)}` : ''}` : 'Not scheduled yet'}</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Address</p>
            <p className="font-medium">{address}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Customer</p>
            <p className="font-medium">{job.customerName} · {job.customerPhone}</p>
          </div>
          {job.notes && (
            <div>
              <p className="text-sm text-muted-foreground">Notes</p>
              <p className="whitespace-pre-line">{job.notes}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener"><Map /> Directions</a></Button>
            <Button asChild variant="outline"><a href={telHref(job.customerPhone)}><Phone /> Call</a></Button>
            <Button asChild variant="outline"><a href={waHref(job.customerPhone)} target="_blank" rel="noopener"><MessageCircle /> WhatsApp</a></Button>
          </div>
        </CardContent>
      </Card>
      {job.status === 'confirmed' && (
        <Button size="lg" className="w-full" onClick={() => complete.mutate()} disabled={complete.isPending}>
          {complete.isPending ? 'Saving…' : 'Mark job completed'}
        </Button>
      )}
    </div>
  );
}
