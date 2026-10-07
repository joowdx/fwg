import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { FieldError } from '@/admin/components/FieldError';
import { MarkdownEditor } from '@/admin/components/MarkdownEditor';
import { Gallery, MainPhoto, type Photo } from '@/admin/components/Photos';
import { PageHeader } from '@/admin/components/Shell';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/admin/components/ui/alert-dialog';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Switch } from '@/admin/components/ui/switch';
import { Textarea } from '@/admin/components/ui/textarea';
import { api, ApiError, errorText } from '@/admin/lib/api';
import { discardUpload } from '@/admin/lib/upload';
import type { Service } from '@/admin/lib/types';

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function ServiceEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { data, isPending, error, refetch, isFetching } = useQuery({ queryKey: ['services', id], queryFn: () => api<Service>(`/admin/services/${id}`), enabled: !isNew });
  if (!isNew && isPending) return <p className="text-muted-foreground">Loading…</p>;
  // Never fall through to an empty form: saving it would create a new service instead of editing this one.
  if (!isNew && (error || !data)) {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-destructive">{errorText(error)}</p>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>Try again</Button>
      </div>
    );
  }
  return <ServiceForm key={id} service={isNew ? null : data!} />;
}

function ServiceForm({ service }: { service: Service | null }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState(service?.title ?? '');
  const [slug, setSlug] = useState(service?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!service);
  const [body, setBody] = useState(service?.body ?? '');
  const [image, setImage] = useState<string | null>(service?.image ?? null);
  const [photos, setPhotos] = useState<Photo[]>(service?.photos ?? []);
  // URLs already saved on this service. Anything else uploaded here and then removed is discarded right away.
  const saved = new Set([service?.image, ...(service?.photos ?? []).map((p) => p.url)]);
  const changeImage = (next: string | null) => { if (image && !saved.has(image) && image !== next) discardUpload(image); setImage(next); };
  const changePhotos = (next: Photo[]) => {
    photos.filter((p) => !saved.has(p.url) && !next.some((n) => n.url === p.url)).forEach((p) => discardUpload(p.url));
    setPhotos(next);
  };
  const [featured, setFeatured] = useState(service?.featured ?? false);
  const [active, setActive] = useState(service?.active ?? true);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const save = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      service ? api<Service>(`/admin/services/${service.id}`, { method: 'PATCH', body: payload }) : api<Service>('/admin/services', { body: payload }),
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ['services'] });
      toast.success(service ? 'Saved. The website is updated.' : 'Service added');
      if (!service) navigate(`/services/${row.id}`, { replace: true });
    },
    onError: (e) => {
      setErrors(e instanceof ApiError && e.fields ? e.fields : {});
      toast.error(errorText(e));
    },
  });
  const remove = useMutation({
    mutationFn: () => api(`/admin/services/${service!.id}`, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['services'] }); toast.success('Service deleted'); navigate('/services'); },
    onError: (e) => toast.error(errorText(e)),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    const f = new FormData(e.currentTarget);
    const hours = Number(f.get('duration'));
    save.mutate({
      title, slug, body, image, photos, featured, active,
      summary: f.get('summary'),
      imageAlt: f.get('imageAlt') || null,
      durationMin: hours ? Math.round(hours * 60) : null,
    });
  };
  const message = (k: string) => errors[k]?.[0];
  const described = (k: string) => (message(k) ? { 'aria-invalid': true as const, 'aria-describedby': `${k}-error` } : {});

  return (
    <>
      <Link to="/services" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Services</Link>
      <PageHeader title={service ? service.title : 'New service'}>
        {service?.active && <Button variant="outline" asChild><a href={`/services/${service.slug}`} target="_blank" rel="noopener">View on website</a></Button>}
      </PageHeader>
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="grid content-start gap-6">
          <Card>
            <CardContent className="grid gap-4 pt-6">
              <div className="grid gap-1.5">
                <Label htmlFor="s-title">Name</Label>
                <Input id="s-title" required minLength={2} maxLength={80} value={title} placeholder="e.g. Deep cleaning"
                  onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} {...described('title')} />
                <FieldError id="title-error">{message('title')}</FieldError>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="s-slug">Web address</Label>
                <div className="flex items-center rounded-md border bg-muted/40 pl-3 text-sm text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
                  /services/
                  <input id="s-slug" required value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }}
                    className="h-9 min-w-0 flex-1 bg-transparent pr-3 text-foreground outline-none" {...described('slug')} />
                </div>
                <FieldError id="slug-error">{message('slug')}</FieldError>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="s-summary">Short description</Label>
                <Textarea id="s-summary" name="summary" rows={2} maxLength={300} defaultValue={service?.summary} placeholder="One or two sentences shown on the cards." {...described('summary')} />
                <FieldError id="summary-error">{message('summary')}</FieldError>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Full description</CardTitle></CardHeader>
            <CardContent>
              <MarkdownEditor value={body} onChange={setBody} rows={14}
                placeholder={'What is included, who it is for, how long it takes.\n\n## Headings start with ##\n- Lists start with a dash'} />
              <p className="mt-2 text-xs text-muted-foreground">Shown on the service's own page.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Showcase</CardTitle>
              <p className="text-sm text-muted-foreground">Photos of your work, shown as a gallery on the service's page.</p>
            </CardHeader>
            <CardContent><Gallery photos={photos} onChange={changePhotos} /></CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardContent className="grid gap-5 pt-6">
              <label className="flex items-center justify-between gap-4">
                <span><span className="block text-sm font-medium">Show on website</span><span className="text-xs text-muted-foreground">Also in the booking form</span></span>
                <Switch checked={active} onCheckedChange={setActive} />
              </label>
              <label className="flex items-center justify-between gap-4">
                <span><span className="block text-sm font-medium">Big card on home page</span><span className="text-xs text-muted-foreground">Others show as a compact list</span></span>
                <Switch checked={featured} onCheckedChange={setFeatured} />
              </label>
              <div className="grid gap-1.5">
                <Label htmlFor="s-duration">Usual duration (hours)</Label>
                <Input id="s-duration" name="duration" type="number" min={0.5} max={24} step={0.5} defaultValue={service?.durationMin ? service.durationMin / 60 : ''} />
                <p className="text-xs text-muted-foreground">Used to suggest an end time when scheduling.</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Main photo</CardTitle></CardHeader>
            <CardContent className="grid gap-3">
              <MainPhoto url={image} onChange={changeImage} />
              <div className="grid gap-1.5">
                <Label htmlFor="s-alt">Describe the photo</Label>
                <Input id="s-alt" name="imageAlt" defaultValue={service?.imageAlt ?? ''} placeholder="For screen readers and search engines" />
              </div>
            </CardContent>
          </Card>
          <div className="flex flex-wrap justify-between gap-2">
            {service && (
              <AlertDialog>
                <AlertDialogTrigger asChild><Button type="button" variant="ghost" className="text-destructive">Delete</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete {service.title}?</AlertDialogTitle>
                    <AlertDialogDescription>It disappears from the website. Past bookings keep the service name. To take it down for a while, turn off "Show on website" instead.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep it</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove.mutate()}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" asChild><Link to="/services">Cancel</Link></Button>
              <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : service ? 'Save' : 'Add service'}</Button>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}
