import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { BookingFields, emptyDraft } from '@/admin/components/BookingFields';
import { Button } from '@/admin/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/admin/components/ui/dialog';
import { Label } from '@/admin/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/admin/components/ui/select';
import { api, ApiError, errorText } from '@/admin/lib/api';
import type { Booking } from '@/admin/lib/types';

const SOURCES = ['phone', 'whatsapp', 'viber', 'email', 'walk-in', 'other'];

// For bookings that come in by phone or message.
export function NewBookingDialog() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [source, setSource] = useState('phone');
  const qc = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: () => api<Booking>('/admin/bookings', { body: { ...draft, source } }),
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      toast.success(`Booking ${b.ref} created`);
      setOpen(false);
      setDraft(emptyDraft());
      navigate(`/bookings/${b.id}`);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus /> New booking</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New booking</DialogTitle>
          <DialogDescription>For requests taken by phone or message. Schedule and assign it on the next screen.</DialogDescription>
        </DialogHeader>
        <form id="new-booking" onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5 sm:w-1/2">
            <Label htmlFor="nb-source">Came in by</Label>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger id="nb-source" className="w-full capitalize"><SelectValue /></SelectTrigger>
              <SelectContent>{SOURCES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <BookingFields value={draft} onChange={setDraft} errors={create.error instanceof ApiError ? create.error.fields : undefined} />
        </form>
        <DialogFooter>
          <Button type="submit" form="new-booking" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create booking'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
