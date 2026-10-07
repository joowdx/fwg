import { useInfiniteQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useDeferredValue } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { NewBookingDialog } from '@/admin/components/NewBookingDialog';
import { PageHeader } from '@/admin/components/Shell';
import { StaffDot, StatusBadge } from '@/admin/components/StatusBadge';
import { Button } from '@/admin/components/ui/button';
import { Input } from '@/admin/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/admin/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/admin/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/admin/components/ui/tabs';
import { api, qs } from '@/admin/lib/api';
import { fmtDate, fmtDateTime } from '@/admin/lib/format';
import { useStaff } from '@/admin/lib/queries';
import { TIME_WINDOWS, type Booking } from '@/admin/lib/types';

const PAGE = 50;

const TABS = [
  { value: 'pending', label: 'Requests' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
];

export default function Bookings() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'pending';
  const staff = params.get('staff') ?? 'any';
  const q = useDeferredValue(params.get('q') ?? '');
  const navigate = useNavigate();
  const { data: team = [] } = useStaff();
  // Newest first, a page at a time. A short page means there is nothing more to load.
  const list = useInfiniteQuery({
    queryKey: ['bookings', 'list', status, staff, q],
    queryFn: ({ pageParam }) => api<Booking[]>(`/admin/bookings${qs({ status: status === 'all' ? undefined : status, staff: staff === 'any' ? undefined : staff, q, limit: PAGE, offset: pageParam })}`),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length < PAGE ? undefined : pages.length * PAGE),
  });
  const { isPending } = list;
  const data = list.data?.pages.flat();
  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    next.set(k, v);
    setParams(next, { replace: true });
  };
  const byId = new Map(team.map((t) => [t.id, t]));

  return (
    <>
      <PageHeader title="Bookings"><NewBookingDialog /></PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs value={status} onValueChange={(v) => update('status', v)} className="max-w-full overflow-x-auto">
          <TabsList>{TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}</TabsList>
        </Tabs>
        <Select value={staff} onValueChange={(v) => update('staff', v)}>
          <SelectTrigger className="w-44" aria-label="Filter by staff"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Anyone</SelectItem>
            <SelectItem value="none">Unassigned</SelectItem>
            {team.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search bookings" placeholder="Name, phone, ref, address" className="pl-8" defaultValue={params.get('q') ?? ''} onChange={(e) => update('q', e.target.value)} />
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Service</TableHead>
              <TableHead className="hidden lg:table-cell">Area</TableHead>
              <TableHead className="hidden sm:table-cell">Team</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Loading…</TableCell></TableRow>}
            {data?.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No bookings here.</TableCell></TableRow>}
            {data?.map((b) => (
              <TableRow key={b.id} className="cursor-pointer" onClick={() => navigate(`/bookings/${b.id}`)}>
                <TableCell className="whitespace-nowrap">
                  {b.scheduledStart ? fmtDateTime(b.scheduledStart) : <>{fmtDate(b.preferredDate)} <span className="text-muted-foreground">· {TIME_WINDOWS[b.timeWindow]}</span></>}
                </TableCell>
                <TableCell>
                  <Link to={`/bookings/${b.id}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{b.customerName}</Link>
                  <div className="text-xs text-muted-foreground">{b.ref}</div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{b.serviceName ?? '—'}</TableCell>
                <TableCell className="hidden lg:table-cell">{b.area ?? '—'}</TableCell>
                <TableCell className="hidden sm:table-cell">
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {b.staffIds.length ? b.staffIds.map((id) => (
                      <span key={id} className="inline-flex items-center gap-1.5 text-sm"><StaffDot color={byId.get(id)?.color} />{byId.get(id)?.name.split(' ')[0]}</span>
                    )) : <span className="text-muted-foreground">—</span>}
                  </div>
                </TableCell>
                <TableCell><StatusBadge status={b.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {list.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
            {list.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        </div>
      )}
    </>
  );
}
