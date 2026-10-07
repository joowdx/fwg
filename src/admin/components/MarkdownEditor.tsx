import { Bold, Heading2, ImagePlus, Italic, Link2, List, Loader2, Quote } from 'lucide-react';
import { marked } from 'marked';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/admin/components/ui/button';
import { Label } from '@/admin/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/admin/components/ui/tabs';
import { Textarea } from '@/admin/components/ui/textarea';
import { errorText } from '@/admin/lib/api';
import { uploadImage } from '@/admin/lib/upload';

// Markdown textarea with a small toolbar, photo upload into the text, and a rendered preview.
export function MarkdownEditor({ value, onChange, rows = 16, placeholder, id = 'md-body', invalid = false, describedBy }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; id?: string; invalid?: boolean; describedBy?: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  // Replace the selection with before+selection+after, keeping the cursor around the selection.
  const wrap = (before: string, after = '', fallback = '') => {
    const el = area.current!;
    const { selectionStart: a, selectionEnd: b } = el;
    const picked = value.slice(a, b) || fallback;
    onChange(value.slice(0, a) + before + picked + after + value.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + picked.length); });
  };
  const linePrefix = (prefix: string) => {
    const el = area.current!;
    const start = value.lastIndexOf('\n', el.selectionStart - 1) + 1;
    onChange(value.slice(0, start) + prefix + value.slice(start));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(el.selectionStart + prefix.length, el.selectionStart + prefix.length); });
  };
  const insertPhoto = async (f: File) => {
    setUploading(true);
    try {
      const url = await uploadImage(f);
      const el = area.current!;
      const at = el.selectionEnd;
      const alt = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      const snippet = `${at && value[at - 1] !== '\n' ? '\n\n' : ''}![${alt}](${url})\n\n`;
      onChange(value.slice(0, at) + snippet + value.slice(at));
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setUploading(false);
    }
  };
  const tools = [
    { label: 'Heading', icon: Heading2, run: () => linePrefix('## ') },
    { label: 'Bold', icon: Bold, run: () => wrap('**', '**', 'bold text') },
    { label: 'Italic', icon: Italic, run: () => wrap('_', '_', 'italic text') },
    { label: 'List', icon: List, run: () => linePrefix('- ') },
    { label: 'Quote', icon: Quote, run: () => linePrefix('> ') },
    { label: 'Link', icon: Link2, run: () => wrap('[', '](https://)', 'link text') },
  ];

  return (
    <Tabs defaultValue="write">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList><TabsTrigger value="write">Write</TabsTrigger><TabsTrigger value="preview">Preview</TabsTrigger></TabsList>
        <div className="flex flex-wrap gap-0.5">
          {tools.map(({ label, icon: Icon, run }) => (
            <Button key={label} type="button" variant="ghost" size="icon" className="size-8" aria-label={label} title={label} onClick={run}><Icon /></Button>
          ))}
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Insert photo" title="Insert photo" disabled={uploading} onClick={() => file.current?.click()}>
            {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          </Button>
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) insertPhoto(f); e.target.value = ''; }} />
        </div>
      </div>
      <TabsContent value="write">
        <Label htmlFor={id} className="sr-only">Content</Label>
        <Textarea ref={area} id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="font-mono text-sm"
          aria-invalid={invalid || undefined} aria-describedby={describedBy}
          onDrop={(e) => { const f = e.dataTransfer.files[0]; if (f?.type.startsWith('image/')) { e.preventDefault(); insertPhoto(f); } }} />
        <p className="mt-2 text-xs text-muted-foreground">Markdown: ## heading, **bold**, - list. Drop a photo into the text to add it.</p>
      </TabsContent>
      <TabsContent value="preview">
        <div className="prose min-h-40 rounded-md border p-4" dangerouslySetInnerHTML={{ __html: marked.parse(value || '_Nothing yet._', { async: false }) }} />
      </TabsContent>
    </Tabs>
  );
}
