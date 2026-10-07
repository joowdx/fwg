import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { FieldError } from '@/admin/components/FieldError';
import { MarkdownEditor } from '@/admin/components/MarkdownEditor';
import { MainPhoto } from '@/admin/components/Photos';
import { PageHeader } from '@/admin/components/Shell';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/admin/components/ui/alert-dialog';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { Switch } from '@/admin/components/ui/switch';
import { Textarea } from '@/admin/components/ui/textarea';
import { api, ApiError, errorText } from '@/admin/lib/api';
import { fromLocalInput, toLocalInput } from '@/admin/lib/format';
import type { Post } from '@/admin/lib/posts';
import { discardUpload } from '@/admin/lib/upload';

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
const mediaIn = (text: string) => text.match(/\/media\/[\w./-]+/g) ?? [];

export default function PostEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { data, isPending, error, refetch, isFetching } = useQuery({ queryKey: ['posts', id], queryFn: () => api<Post>(`/admin/posts/${id}`), enabled: !isNew });
  if (!isNew && isPending) return <p className="text-muted-foreground">Loading…</p>;
  // Never fall through to an empty form: saving it would create a new post instead of editing this one.
  if (!isNew && (error || !data)) {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-destructive">{errorText(error)}</p>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>Try again</Button>
      </div>
    );
  }
  return <PostForm key={id} post={isNew ? null : data!} />;
}

function PostForm({ post }: { post: Post | null }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [body, setBody] = useState(post?.body ?? '');
  const [cover, setCover] = useState<string | null>(post?.cover ?? null);
  const [published, setPublished] = useState(post?.status === 'published');
  const [date, setDate] = useState(toLocalInput(post?.publishedAt ?? null));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  // Photos already saved on this post. A new cover replaced before saving is discarded right away.
  const saved = new Set([post?.cover, ...mediaIn(post?.body ?? '')]);
  const changeCover = (next: string | null) => { if (cover && !saved.has(cover) && cover !== next) discardUpload(cover); setCover(next); };

  const save = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      post ? api<Post>(`/admin/posts/${post.id}`, { method: 'PATCH', body: payload }) : api<Post>('/admin/posts', { body: payload }),
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      setDate(toLocalInput(row.publishedAt));
      toast.success(row.status === 'published' ? 'Saved. The blog is updated.' : 'Draft saved');
      if (!post) navigate(`/posts/${row.id}`, { replace: true });
    },
    onError: (e) => {
      setErrors(e instanceof ApiError && e.fields ? e.fields : {});
      toast.error(errorText(e));
    },
  });
  const remove = useMutation({
    mutationFn: () => api(`/admin/posts/${post!.id}`, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['posts'] }); toast.success('Post deleted'); navigate('/posts'); },
    onError: (e) => toast.error(errorText(e)),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    const f = new FormData(e.currentTarget);
    save.mutate({
      title, slug, body, cover,
      excerpt: f.get('excerpt'),
      coverAlt: f.get('coverAlt') || null,
      status: published ? 'published' : 'draft',
      publishedAt: fromLocalInput(date),
    });
  };
  const message = (k: string) => errors[k]?.[0];
  const described = (k: string) => (message(k) ? { 'aria-invalid': true as const, 'aria-describedby': `${k}-error` } : {});

  return (
    <>
      <Link to="/posts" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Blog</Link>
      <PageHeader title={post ? post.title : 'New post'}>
        {post?.status === 'published' && <Button variant="outline" asChild><a href={`/blog/${post.slug}`} target="_blank" rel="noopener">View on website</a></Button>}
      </PageHeader>
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="grid content-start gap-6">
          <Card>
            <CardContent className="grid gap-4 pt-6">
              <div className="grid gap-1.5">
                <Label htmlFor="p-title">Title</Label>
                <Input id="p-title" required minLength={2} maxLength={140} value={title} placeholder="e.g. 5 tips for a spotless kitchen"
                  onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} {...described('title')} />
                <FieldError id="title-error">{message('title')}</FieldError>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="p-slug">Web address</Label>
                <div className="flex items-center rounded-md border bg-muted/40 pl-3 text-sm text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
                  /blog/
                  <input id="p-slug" required value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }}
                    className="h-9 min-w-0 flex-1 bg-transparent pr-3 text-foreground outline-none" {...described('slug')} />
                </div>
                <FieldError id="slug-error">{message('slug')}</FieldError>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="p-excerpt">Short summary</Label>
                <Textarea id="p-excerpt" name="excerpt" rows={2} maxLength={300} defaultValue={post?.excerpt} placeholder="Shown on the blog list and in search results." {...described('excerpt')} />
                <FieldError id="excerpt-error">{message('excerpt')}</FieldError>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Article</CardTitle></CardHeader>
            <CardContent>
              <MarkdownEditor id="p-body" value={body} onChange={setBody} rows={22} placeholder={'Write the post here.\n\n## Headings start with ##\n- Lists start with a dash'} invalid={!!message('body')} describedBy={message('body') ? 'body-error' : undefined} />
              <FieldError id="body-error">{message('body')}</FieldError>
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardContent className="grid gap-5 pt-6">
              <label className="flex items-center justify-between gap-4">
                <span><span className="block text-sm font-medium">Published</span><span className="text-xs text-muted-foreground">Off keeps it as a draft</span></span>
                <Switch checked={published} onCheckedChange={setPublished} />
              </label>
              <div className="grid gap-1.5">
                <Label htmlFor="p-date">Date shown on the post</Label>
                <Input id="p-date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} {...described('publishedAt')} />
                <p className="text-xs text-muted-foreground">Leave empty to use the moment you publish.</p>
                <FieldError id="publishedAt-error">{message('publishedAt')}</FieldError>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Cover photo</CardTitle></CardHeader>
            <CardContent className="grid gap-3">
              <MainPhoto url={cover} onChange={changeCover} describedBy={message('cover') ? 'cover-error' : undefined} />
              <div className="grid gap-1.5">
                <Label htmlFor="p-alt">Describe the photo</Label>
                <Input id="p-alt" name="coverAlt" defaultValue={post?.coverAlt ?? ''} placeholder="For screen readers and search engines" />
              </div>
              <FieldError id="cover-error">{message('cover')}</FieldError>
            </CardContent>
          </Card>
          <div className="flex flex-wrap justify-between gap-2">
            {post && (
              <AlertDialog>
                <AlertDialogTrigger asChild><Button type="button" variant="ghost" className="text-destructive">Delete</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                    <AlertDialogDescription>It disappears from the blog along with its photos. To take it down for a while, turn off "Published" instead.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep it</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove.mutate()}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" asChild><Link to="/posts">Cancel</Link></Button>
              <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : post ? 'Save' : published ? 'Publish' : 'Save draft'}</Button>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}
