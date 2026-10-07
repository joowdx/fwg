import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { MainPhoto } from '@/admin/components/Photos';
import { PageHeader } from '@/admin/components/Shell';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/admin/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/admin/components/ui/tabs';
import { Textarea } from '@/admin/components/ui/textarea';
import { api, ApiError, errorText } from '@/admin/lib/api';
import { discardUpload } from '@/admin/lib/upload';
import type { Settings as AllSettings, SettingKey } from '@/lib/settings';

// Icons the About values can use. Names are Phosphor icons rendered by the public site.
const ICONS = {
  'ph:users-three-light': 'Team', 'ph:leaf-light': 'Leaf', 'ph:clock-light': 'Clock', 'ph:shield-check-light': 'Shield',
  'ph:sparkle-light': 'Sparkle', 'ph:star-light': 'Star', 'ph:heart-light': 'Heart', 'ph:hand-heart-light': 'Caring hand',
  'ph:broom-light': 'Broom', 'ph:house-light': 'House', 'ph:calendar-check-light': 'Calendar', 'ph:thumbs-up-light': 'Thumbs up',
  'ph:medal-light': 'Medal', 'ph:handshake-light': 'Handshake', 'ph:map-pin-light': 'Map pin', 'ph:seal-check-light': 'Seal',
  'ph:smiley-light': 'Smiley',
} as const;

export default function Settings() {
  const { data, isPending } = useQuery({ queryKey: ['settings'], queryFn: () => api<AllSettings>('/admin/settings') });
  if (isPending || !data) return <p className="text-muted-foreground">Loading…</p>;
  return (
    <>
      <PageHeader title="Website settings"><ClearCache /></PageHeader>
      <Tabs defaultValue="contact">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="contact">Contact</TabsTrigger>
          <TabsTrigger value="home">Home page</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
          <TabsTrigger value="seo">Search engines</TabsTrigger>
        </TabsList>
        <TabsContent value="contact"><ContactForm value={data.contact} /></TabsContent>
        <TabsContent value="home"><HomeForm hero={data.hero} home={data.home} /></TabsContent>
        <TabsContent value="about"><AboutForm value={data.about} /></TabsContent>
        <TabsContent value="seo"><SeoForm value={data.seo} /></TabsContent>
      </Tabs>
    </>
  );
}

// Public pages are cached at the edge for a day. Saves purge it already; this is for after a deploy.
function ClearCache() {
  const clear = useMutation({
    mutationFn: () => api('/admin/cache', { method: 'POST' }),
    onSuccess: () => toast.success('Site cache cleared. Visitors get fresh pages now.'),
    onError: (e) => toast.error(errorText(e)),
  });
  return (
    <Button variant="outline" onClick={() => clear.mutate()} disabled={clear.isPending}>
      <RefreshCw /> {clear.isPending ? 'Clearing…' : 'Clear site cache'}
    </Button>
  );
}

// Saves one settings key and reports field errors.
function useSave<K extends SettingKey>(key: K) {
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const m = useMutation({
    mutationFn: (value: AllSettings[K]) => api<AllSettings[K]>(`/admin/settings/${key}`, { method: 'PUT', body: value }),
    onMutate: () => setErrors({}),
    onSuccess: (value) => {
      qc.setQueryData<AllSettings>(['settings'], (old) => old && { ...old, [key]: value });
      toast.success('Saved. The website is updated.');
    },
    onError: (e) => { setErrors(e instanceof ApiError && e.fields ? e.fields : {}); toast.error(errorText(e)); },
  });
  return { save: m.mutateAsync, pending: m.isPending, errors };
}

// Controlled object state with a typed field setter.
function useFields<T extends object>(initial: T) {
  const [v, setV] = useState(initial);
  const field = <K extends keyof T>(k: K) => ({
    value: v[k] as string,
    onChange: (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value })),
  });
  return { v, setV, field };
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string[]; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error?.[0] && <p className="text-sm text-destructive">{error[0]}</p>}
    </div>
  );
}

function SaveBar({ pending }: { pending: boolean }) {
  return <div className="flex justify-end"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button></div>;
}

// A photo picker that discards uploads replaced before saving. `saved` is the photo currently live on the site.
function usePhoto(saved: string) {
  const [url, setUrl] = useState<string | null>(saved);
  const change = (next: string | null) => { if (url && url !== saved && url !== next) discardUpload(url); setUrl(next); };
  return { url, change };
}

const digits = (phone: string) => phone.replace(/\D/g, '');

function ContactForm({ value }: { value: AllSettings['contact'] }) {
  const { v, field } = useFields(value);
  const { save, pending, errors } = useSave('contact');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    // Call, WhatsApp and Viber links all follow the one phone number.
    const d = digits(v.phoneDisplay);
    save({ ...v, phoneHref: `tel:+${d}`, whatsapp: `https://wa.me/${d}`, viber: `viber://chat?number=%2B${d}` });
  };
  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-6">
      <Card>
        <CardHeader><CardTitle>Business</CardTitle><CardDescription>Shown in the header, footer, contact buttons and emails.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="c-name" label="Business name" error={errors.name}><Input id="c-name" required {...field('name')} /></Field>
          <Field id="c-city" label="City" error={errors.city}><Input id="c-city" {...field('city')} /></Field>
          <Field id="c-phone" label="Phone (with country code)" hint="Used for Call, WhatsApp and Viber." error={errors.phoneDisplay}>
            <Input id="c-phone" type="tel" required placeholder="+30 690 000 0000" {...field('phoneDisplay')} />
          </Field>
          <Field id="c-email" label="Email" hint="New booking alerts go here." error={errors.email}><Input id="c-email" type="email" required {...field('email')} /></Field>
          <Field id="c-fb" label="Facebook page" error={errors.facebook}><Input id="c-fb" type="url" placeholder="https://facebook.com/…" {...field('facebook')} /></Field>
          <Field id="c-ig" label="Instagram" error={errors.instagram}><Input id="c-ig" type="url" placeholder="https://instagram.com/…" {...field('instagram')} /></Field>
          <Field id="c-url" label="Website address" error={errors.url}><Input id="c-url" type="url" required {...field('url')} /></Field>
        </CardContent>
      </Card>
      <SaveBar pending={pending} />
    </form>
  );
}

function HomeForm({ hero, home }: { hero: AllSettings['hero']; home: AllSettings['home'] }) {
  const h = useFields(hero);
  const s = useFields(home);
  const photo = usePhoto(hero.image);
  const heroSave = useSave('hero');
  const homeSave = useSave('home');
  const errors = { ...homeSave.errors, ...heroSave.errors };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await heroSave.save({ ...h.v, image: photo.url ?? '' });
      await homeSave.save(s.v);
    } catch { /* toasts already shown */ }
  };
  const words = h.v.title.split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}'-]/gu, '')).filter(Boolean);
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6">
      <Card>
        <CardHeader><CardTitle>Top of the page</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <Field id="h-eyebrow" label="Small line above the title" error={errors.eyebrow}><Input id="h-eyebrow" {...h.field('eyebrow')} /></Field>
          <Field id="h-title" label="Title" error={errors.title}><Input id="h-title" required {...h.field('title')} /></Field>
          <Field id="h-highlight" label="Highlighted word" hint="One word from the title, shown on the green tag." error={errors.highlight}>
            <Select value={words.includes(h.v.highlight) ? h.v.highlight : ''} onValueChange={(x) => h.setV((o) => ({ ...o, highlight: x }))}>
              <SelectTrigger id="h-highlight" className="w-56"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>{[...new Set(words)].map((w) => <SelectItem key={w} value={w}>{w}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="h-sub" label="Text under the title" error={errors.sub}><Textarea id="h-sub" rows={2} {...h.field('sub')} /></Field>
          <div className="grid gap-4 sm:grid-cols-[16rem_1fr]">
            <MainPhoto url={photo.url} onChange={photo.change} />
            <Field id="h-alt" label="Describe the photo" error={errors.image ?? errors.imageAlt}><Input id="h-alt" {...h.field('imageAlt')} /></Field>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Section titles</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="s-st" label="Services title"><Input id="s-st" {...s.field('servicesTitle')} /></Field>
          <Field id="s-ss" label="Services text"><Input id="s-ss" {...s.field('servicesSub')} /></Field>
          <Field id="s-mt" label="Other services title"><Input id="s-mt" {...s.field('moreTitle')} /></Field>
          <Field id="s-rt" label="Reviews title"><Input id="s-rt" {...s.field('reviewsTitle')} /></Field>
          <Field id="s-bt" label="Booking title"><Input id="s-bt" {...s.field('bookingTitle')} /></Field>
          <Field id="s-bs" label="Booking text"><Input id="s-bs" {...s.field('bookingSub')} /></Field>
          <Field id="s-ft" label="FAQ title"><Input id="s-ft" {...s.field('faqTitle')} /></Field>
          <Field id="s-ct" label="Contact title"><Input id="s-ct" {...s.field('contactTitle')} /></Field>
          <div className="sm:col-span-2"><Field id="s-cs" label="Contact text"><Textarea id="s-cs" rows={2} {...s.field('contactSub')} /></Field></div>
        </CardContent>
      </Card>
      <SaveBar pending={heroSave.pending || homeSave.pending} />
    </form>
  );
}

function AboutForm({ value }: { value: AllSettings['about'] }) {
  const { v, setV, field } = useFields(value);
  const photo = usePhoto(value.image);
  const { save, pending, errors } = useSave('about');
  type Value = AllSettings['about']['values'][number];
  const setValue = (i: number, patch: Partial<Value>) => setV((o) => ({ ...o, values: o.values.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const submit = (e: FormEvent) => { e.preventDefault(); save({ ...v, image: photo.url ?? '' }).catch(() => {}); };
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6">
      <Card>
        <CardHeader><CardTitle>About us</CardTitle><CardDescription>Shown on the home page and the About page.</CardDescription></CardHeader>
        <CardContent className="grid gap-4">
          <Field id="a-title" label="Title" error={errors.title}><Input id="a-title" required {...field('title')} /></Field>
          <Field id="a-body" label="Text" error={errors.body}><Textarea id="a-body" rows={4} {...field('body')} /></Field>
          <div className="grid gap-4 sm:grid-cols-[16rem_1fr]">
            <MainPhoto url={photo.url} onChange={photo.change} />
            <Field id="a-alt" label="Describe the photo" error={errors.image ?? errors.imageAlt}><Input id="a-alt" {...field('imageAlt')} /></Field>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>What sets you apart</CardTitle><CardDescription>Short points shown with an icon next to the photo.</CardDescription></CardHeader>
        <CardContent className="grid gap-4">
          {v.values.map((x, i) => (
            <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[10rem_1fr_auto]">
              <Select value={x.icon} onValueChange={(icon) => setValue(i, { icon })}>
                <SelectTrigger aria-label="Icon"><SelectValue placeholder="Icon" /></SelectTrigger>
                <SelectContent>{Object.entries(ICONS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}</SelectContent>
              </Select>
              <div className="grid gap-2">
                <Input aria-label="Point title" required value={x.title} onChange={(e) => setValue(i, { title: e.target.value })} placeholder="e.g. Trained team" />
                <Textarea aria-label="Point text" rows={2} value={x.body} onChange={(e) => setValue(i, { body: e.target.value })} />
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove point" onClick={() => setV((o) => ({ ...o, values: o.values.filter((_, j) => j !== i) }))}><Trash2 /></Button>
            </div>
          ))}
          {v.values.length < 6 && (
            <Button type="button" variant="outline" className="justify-self-start"
              onClick={() => setV((o) => ({ ...o, values: [...o.values, { icon: 'ph:sparkle-light', title: '', body: '' }] }))}><Plus /> Add a point</Button>
          )}
          {errors.values?.[0] && <p className="text-sm text-destructive">{errors.values[0]}</p>}
        </CardContent>
      </Card>
      <SaveBar pending={pending} />
    </form>
  );
}

function SeoForm({ value }: { value: AllSettings['seo'] }) {
  const { v, field } = useFields(value);
  const { save, pending, errors } = useSave('seo');
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(v).catch(() => {}); }} className="grid max-w-2xl gap-6">
      <Card>
        <CardHeader><CardTitle>Google and link previews</CardTitle><CardDescription>Used for the home page in search results and when the site is shared.</CardDescription></CardHeader>
        <CardContent className="grid gap-4">
          <Field id="o-title" label="Title" hint={`${v.title.length} of about 60 characters`} error={errors.title}><Input id="o-title" required {...field('title')} /></Field>
          <Field id="o-desc" label="Description" hint={`${v.description.length} of about 155 characters`} error={errors.description}><Textarea id="o-desc" rows={3} required {...field('description')} /></Field>
        </CardContent>
      </Card>
      <SaveBar pending={pending} />
    </form>
  );
}
