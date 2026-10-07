import { Plus } from 'lucide-react';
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
import { useOrderedList, type Faq } from '@/admin/lib/reviews';

export default function Faqs() {
  const list = useOrderedList<Faq>('faqs');
  const [editing, setEditing] = useState<Faq | 'new' | null>(null);

  return (
    <>
      <PageHeader title="FAQ"><Button onClick={() => setEditing('new')}><Plus /> Add question</Button></PageHeader>
      <OrderedList rows={list.rows} isPending={list.isPending} empty="No questions yet." label={(q) => q.question}
        move={list.move} onEdit={setEditing} onDelete={(q) => list.remove(q.id)}>
        {(q) => (
          <div className={q.published ? '' : 'opacity-60'}>
            <p className="font-medium">{q.question} {!q.published && <Badge variant="outline" className="ml-1 align-middle">Hidden</Badge>}</p>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{q.answer}</p>
            <label className="mt-3 flex items-center gap-2 text-sm"><Switch checked={q.published} onCheckedChange={(published) => list.patch({ id: q.id, published })} aria-label={`Publish ${q.question}`} /> Show</label>
          </div>
        )}
      </OrderedList>
      <p className="mt-3 text-sm text-muted-foreground">The order here is the order on the website.</p>
      <FaqDialog key={editing === 'new' ? 'new' : editing?.id ?? 'closed'} faq={editing} onClose={() => setEditing(null)} save={list.save.mutateAsync} pending={list.save.isPending} />
    </>
  );
}

function FaqDialog({ faq, onClose, save, pending }: {
  faq: Faq | 'new' | null; onClose: () => void; save: (q: Partial<Faq>) => Promise<unknown>; pending: boolean;
}) {
  const q = faq === 'new' ? null : faq;
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await save({ id: q?.id, question: String(f.get('question')), answer: String(f.get('answer')) });
      toast.success(q ? 'Question saved' : 'Question added');
      onClose();
    } catch (err) {
      setErrors(err instanceof ApiError && err.fields ? err.fields : {});
      toast.error(errorText(err));
    }
  };
  const message = (k: string) => errors[k]?.[0];
  const described = (k: string) => (message(k) ? { 'aria-invalid': true as const, 'aria-describedby': `${k}-error` } : {});
  return (
    <Dialog open={!!faq} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{q ? 'Edit question' : 'Add a question'}</DialogTitle></DialogHeader>
        <form id="faq-form" key={q?.id ?? 'new'} onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="q-question">Question</Label>
            <Input id="q-question" name="question" required minLength={5} maxLength={200} defaultValue={q?.question} placeholder="e.g. Do you bring your own products?" {...described('question')} />
            <FieldError id="question-error">{message('question')}</FieldError>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="q-answer">Answer</Label>
            <Textarea id="q-answer" name="answer" rows={5} required minLength={2} maxLength={2000} defaultValue={q?.answer} {...described('answer')} />
            <FieldError id="answer-error">{message('answer')}</FieldError>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="faq-form" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
