import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ExternalLink, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/admin/components/Shell';
import { Badge } from '@/admin/components/ui/badge';
import { Button } from '@/admin/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/admin/components/ui/table';
import { api, errorText } from '@/admin/lib/api';
import type { Service } from '@/admin/lib/types';

export const useServiceList = () => useQuery({ queryKey: ['services', 'full'], queryFn: () => api<Service[]>('/admin/services') });

export default function Services() {
  const { data: rows = [], isPending } = useServiceList();
  const qc = useQueryClient();
  const reorder = useMutation({
    mutationFn: (ids: string[]) => api('/admin/services/order', { body: { ids } }),
    onMutate: (ids) => {
      // Move rows immediately; the server confirms in the background.
      qc.setQueryData<Service[]>(['services', 'full'], (old) => ids.map((id) => old!.find((s) => s.id === id)!));
    },
    onError: (e) => toast.error(errorText(e)),
    onSettled: () => qc.invalidateQueries({ queryKey: ['services'] }),
  });
  const move = (i: number, by: -1 | 1) => {
    const ids = rows.map((r) => r.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    reorder.mutate(ids);
  };

  return (
    <>
      <PageHeader title="Services"><Button asChild><Link to="/services/new"><Plus /> New service</Link></Button></PageHeader>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Order</TableHead>
              <TableHead>Service</TableHead>
              <TableHead className="hidden sm:table-cell">Duration</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">Loading…</TableCell></TableRow>}
            {!isPending && !rows.length && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">No services yet.</TableCell></TableRow>}
            {rows.map((s, i) => (
              <TableRow key={s.id} className={s.active ? '' : 'opacity-60'}>
                <TableCell>
                  <div className="flex">
                    <Button variant="ghost" size="icon" className="size-8" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
                    <Button variant="ghost" size="icon" className="size-8" aria-label={`Move ${s.title} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
                  </div>
                </TableCell>
                <TableCell>
                  <Link to={`/services/${s.id}`} className="font-medium hover:underline">{s.title}</Link>
                  <div className="mt-1 line-clamp-1 text-sm text-muted-foreground">{s.summary}</div>
                  <div className="mt-1 flex gap-1">
                    {s.featured && <Badge variant="secondary">Big card on home</Badge>}
                    {!s.active && <Badge variant="outline">Hidden</Badge>}
                  </div>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{s.durationMin ? `${s.durationMin / 60} h` : '—'}</TableCell>
                <TableCell>
                  {s.active && (
                    <Button variant="ghost" size="icon" asChild>
                      <a href={`/services/${s.slug}`} target="_blank" rel="noopener" aria-label={`View ${s.title} on the website`}><ExternalLink /></a>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">The order here is the order on the website. Hidden services don't show on the website or the booking form.</p>
    </>
  );
}
