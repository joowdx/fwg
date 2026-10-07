// Request and customer fields shared by "New booking" and the booking detail editor.
import { FieldError } from '@/admin/components/FieldError';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/admin/components/ui/select';
import { Textarea } from '@/admin/components/ui/textarea';
import { useServices } from '@/admin/lib/queries';
import { TIME_WINDOWS, type Booking } from '@/admin/lib/types';

export type BookingDraft = Pick<Booking, 'serviceId' | 'preferredDate' | 'timeWindow' | 'customerName' | 'customerPhone' | 'customerEmail' | 'address' | 'area' | 'notes'>;

export const emptyDraft = (): BookingDraft => ({
  serviceId: null, preferredDate: new Date().toLocaleDateString('en-CA'), timeWindow: 'flexible',
  customerName: '', customerPhone: '', customerEmail: '', address: '', area: '', notes: '',
});

export function BookingFields({ value, onChange, errors }: { value: BookingDraft; onChange: (v: BookingDraft) => void; errors?: Record<string, string[]> }) {
  const { data: services = [] } = useServices();
  const set = <K extends keyof BookingDraft>(k: K, v: BookingDraft[K]) => onChange({ ...value, [k]: v });
  const message = (k: string) => errors?.[k]?.[0];
  const described = (k: string) => (message(k) ? { 'aria-invalid': true as const, 'aria-describedby': `${k}-error` } : {});
  const text = (k: 'customerName' | 'customerPhone' | 'customerEmail' | 'address' | 'area', label: string, type = 'text', required = false) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`bf-${k}`}>{label}</Label>
      <Input id={`bf-${k}`} type={type} required={required} value={value[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...described(k)} />
      <FieldError id={`${k}-error`}>{message(k)}</FieldError>
    </div>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="bf-service">Service</Label>
        <Select value={value.serviceId ?? 'none'} onValueChange={(v) => set('serviceId', v === 'none' ? null : v)}>
          <SelectTrigger id="bf-service" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Not specified</SelectItem>
            {services.map((s) => <SelectItem key={s.id} value={s.id}>{s.title}{s.active ? '' : ' (hidden)'}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="bf-date">Preferred date</Label>
        <Input id="bf-date" type="date" required value={value.preferredDate} onChange={(e) => set('preferredDate', e.target.value)} {...described('preferredDate')} />
        <FieldError id="preferredDate-error">{message('preferredDate')}</FieldError>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="bf-time">Time of day</Label>
        <Select value={value.timeWindow} onValueChange={(v) => set('timeWindow', v as BookingDraft['timeWindow'])}>
          <SelectTrigger id="bf-time" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(TIME_WINDOWS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {text('customerName', 'Customer name', 'text', true)}
      {text('customerPhone', 'Phone', 'tel', true)}
      {text('customerEmail', 'Email', 'email')}
      {text('area', 'Area')}
      <div className="sm:col-span-2">{text('address', 'Address', 'text', true)}</div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="bf-notes">Customer notes</Label>
        <Textarea id="bf-notes" rows={3} value={value.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
      </div>
    </div>
  );
}
