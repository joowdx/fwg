import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/admin/components/ui/button';
import { Input } from '@/admin/components/ui/input';
import { errorText } from '@/admin/lib/api';
import { uploadImage } from '@/admin/lib/upload';
import { cn } from '@/admin/lib/utils';

export interface Photo { url: string; alt: string | null }

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';

// Hidden file input plus drag-and-drop. Uploads run in parallel; each finished URL is handed to onUploaded.
function useUploader(onUploaded: (urls: string[]) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const run = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return;
    setBusy((n) => n + images.length);
    const results = await Promise.allSettled(images.map(uploadImage));
    setBusy((n) => n - images.length);
    const urls = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    results.forEach((r) => r.status === 'rejected' && toast.error(errorText(r.reason)));
    if (urls.length) onUploaded(urls);
  };
  const drop = {
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => { e.preventDefault(); run([...e.dataTransfer.files]); },
  };
  const picker = (multiple: boolean) => (
    <input ref={input} type="file" accept={ACCEPT} multiple={multiple} hidden
      onChange={(e) => { run([...(e.target.files ?? [])]); e.target.value = ''; }} />
  );
  return { busy, open: () => input.current?.click(), drop, picker };
}

export function MainPhoto({ url, onChange, describedBy }: { url: string | null; onChange: (url: string | null) => void; describedBy?: string }) {
  const up = useUploader(([first]) => onChange(first));
  return (
    <div className="grid gap-2" {...up.drop}>
      {up.picker(false)}
      {url ? (
        <img src={url} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
      ) : (
        <button type="button" onClick={up.open} aria-invalid={describedBy ? true : undefined} aria-describedby={describedBy} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-sm text-muted-foreground hover:bg-muted/50">
          {up.busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          {up.busy ? 'Uploading…' : 'Add a photo'}
        </button>
      )}
      {url && (
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={up.open} disabled={!!up.busy} aria-invalid={describedBy ? true : undefined} aria-describedby={describedBy}>{up.busy ? 'Uploading…' : 'Replace'}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>Remove</Button>
        </div>
      )}
    </div>
  );
}

export function Gallery({ photos, onChange }: { photos: Photo[]; onChange: (photos: Photo[]) => void }) {
  // Read the latest list inside async upload callbacks.
  const latest = useRef(photos);
  latest.current = photos;
  const up = useUploader((urls) => onChange([...latest.current, ...urls.map((url) => ({ url, alt: null }))]));
  const [over, setOver] = useState(false);
  const move = (i: number, by: -1 | 1) => {
    const next = [...photos];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  const set = (i: number, patch: Partial<Photo>) => onChange(photos.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  return (
    <div
      className={cn('grid gap-4 rounded-md', over && 'ring-2 ring-ring ring-offset-4 ring-offset-card')}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { setOver(false); up.drop.onDrop(e); }}
    >
      {up.picker(true)}
      {photos.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.url} className="grid gap-2">
              <div className="group relative">
                <img src={p.url} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
                <div className="absolute inset-x-2 bottom-2 flex justify-between">
                  <div className="flex gap-1">
                    <Button type="button" size="icon-lg" variant="secondary" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowLeft /></Button>
                    <Button type="button" size="icon-lg" variant="secondary" aria-label={`Move photo ${i + 1} later`} disabled={i === photos.length - 1} onClick={() => move(i, 1)}><ArrowRight /></Button>
                  </div>
                  <Button type="button" size="icon-lg" variant="secondary" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(photos.filter((_, j) => j !== i))}><Trash2 /></Button>
                </div>
              </div>
              <Input value={p.alt ?? ''} onChange={(e) => set(i, { alt: e.target.value || null })} placeholder="What's in the photo?" aria-label={`Description for photo ${i + 1}`} className="h-8 text-sm" />
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={up.open} disabled={!!up.busy}
        className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-md border border-dashed p-4 text-sm text-muted-foreground hover:bg-muted/50 disabled:opacity-70">
        {up.busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
        <span>{up.busy ? `Uploading ${up.busy}…` : 'Add photos'}</span>
        {!up.busy && <span className="text-xs">or drop them here. JPEG, PNG, WebP. Large photos are resized.</span>}
      </button>
    </div>
  );
}
