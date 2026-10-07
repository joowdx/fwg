import { Plus, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { FieldError } from '@/admin/components/FieldError';
import { OrderedList } from '@/admin/components/OrderedList';
import { PageHeader } from '@/admin/components/Shell';
import { Badge } from '@/admin/components/ui/badge';
import { Button } from '@/admin/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/admin/components/ui/dialog';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Switch } from '@/admin/components/ui/switch';
import { Textarea } from '@/admin/components/ui/textarea';
import { ApiError, errorText } from '@/admin/lib/api';
import { useOrderedList, type Testimonial } from '@/admin/lib/reviews';

const Stars = ({ n }: { n: number }) => (
  <span className="inline-flex text-amber-500" aria-label={`${n} out of 5 stars`}>
    {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-3.5 ${i < n ? 'fill-current' : 'opacity-30'}`} />)}
  </span>
);

export default function Reviews() {
  const list = useOrderedList<Testimonial>('testimonials');
  const [editing, setEditing] = useState<Testimonial | 'new' | null>(null);

  return (
    <>
      <PageHeader title="Reviews"><Button onClick={() => setEditing('new')}><Plus /> Add review</Button></PageHeader>
      <OrderedList rows={list.rows} isPending={list.isPending} empty="No reviews yet." label={(r) => r.name}
        move={list.move} onEdit={setEditing} onDelete={(r) => list.remove(r.id)}>
        {(r) => (
          <div className={r.published ? '' : 'opacity-60'}>
            <p className="line-clamp-3 text-sm">“{r.quote}”</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">{r.name}</span>
              {r.role && <span className="text-muted-foreground">{r.role}</span>}
              {r.rating && <Stars n={r.rating} />}
              {r.featured && <Badge variant="secondary">On home page</Badge>}
              {!r.published && <Badge variant="outline">Hidden</Badge>}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><Switch checked={r.published} onCheckedChange={(published) => list.patch({ id: r.id, published })} aria-label={`Publish ${r.name}`} /> Show</label>
              <label className="flex items-center gap-2"><Switch checked={r.featured} onCheckedChange={(featured) => list.patch({ id: r.id, featured })} aria-label={`Show ${r.name} on the home page`} /> On home page</label>
            </div>
          </div>
        )}
      </OrderedList>
      <p className="mt-3 text-sm text-muted-foreground">The order here is the order on the website. All shown reviews are on the reviews page; the first three marked “On home page” also appear on the home and About pages.</p>
      <ReviewDialog key={editing === 'new' ? 'new' : editing?.id ?? 'closed'} review={editing} onClose={() => setEditing(null)} save={list.save.mutateAsync} pending={list.save.isPending} />
    </>
  );
}

function ReviewDialog({ review, onClose, save, pending }: {
  review: Testimonial | 'new' | null; onClose: () => void; save: (r: Partial<Testimonial>) => Promise<unknown>; pending: boolean;
}) {
  const r = review === 'new' ? null : review;
  const [rating, setRating] = useState(r?.rating ?? 5);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await save({ id: r?.id, quote: String(f.get('quote')), name: String(f.get('name')), role: String(f.get('role')) || null, rating });
      toast.success(r ? 'Review saved' : 'Review added');
      onClose();
    } catch (err) {
      setErrors(err instanceof ApiError && err.fields ? err.fields : {});
      toast.error(errorText(err));
    }
  };
  const message = (k: string) => errors[k]?.[0];
  const described = (k: string) => (message(k) ? { 'aria-invalid': true as const, 'aria-describedby': `${k}-error` } : {});
  return (
    <Dialog open={!!review} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{r ? 'Edit review' : 'Add a review'}</DialogTitle></DialogHeader>
        <form id="review-form" key={r?.id ?? 'new'} onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="r-quote">What they said</Label>
            <Textarea id="r-quote" name="quote" rows={4} required minLength={5} maxLength={1500} defaultValue={r?.quote} {...described('quote')} />
            <FieldError id="quote-error">{message('quote')}</FieldError>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="r-name">Name</Label>
              <Input id="r-name" name="name" required maxLength={80} defaultValue={r?.name} placeholder="e.g. Maria K." {...described('name')} />
              <FieldError id="name-error">{message('name')}</FieldError>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="r-role">Who they are</Label>
              <Input id="r-role" name="role" maxLength={80} defaultValue={r?.role ?? ''} placeholder="e.g. Airbnb host, Kifisia" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <span className="text-sm font-medium">Rating</span>
            <div className="flex gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}
                  className="rounded p-0.5 text-amber-500 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                  <Star className={`size-6 ${n <= rating ? 'fill-current' : 'opacity-30'}`} />
                </button>
              ))}
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="review-form" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
