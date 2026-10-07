import { useQuery } from '@tanstack/react-query';
import { ExternalLink, ImageOff, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/admin/components/Shell';
import { Badge } from '@/admin/components/ui/badge';
import { Button } from '@/admin/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/admin/components/ui/table';
import { api } from '@/admin/lib/api';
import { fmtDateTime } from '@/admin/lib/format';
import type { PostSummary } from '@/admin/lib/posts';

export default function Posts() {
  const { data: rows = [], isPending } = useQuery({ queryKey: ['posts'], queryFn: () => api<PostSummary[]>('/admin/posts') });

  return (
    <>
      <PageHeader title="Blog"><Button asChild><Link to="/posts/new"><Plus /> New post</Link></Button></PageHeader>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20 hidden sm:table-cell" />
              <TableHead>Post</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">Loading…</TableCell></TableRow>}
            {!isPending && !rows.length && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">No posts yet.</TableCell></TableRow>}
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="hidden sm:table-cell">
                  {p.cover
                    ? <img src={p.cover} alt="" className="aspect-[4/3] w-16 rounded-md object-cover" loading="lazy" />
                    : <div className="grid aspect-[4/3] w-16 place-items-center rounded-md bg-muted text-muted-foreground"><ImageOff className="size-4" /></div>}
                </TableCell>
                <TableCell>
                  <Link to={`/posts/${p.id}`} className="font-medium hover:underline">{p.title}</Link>
                  {p.excerpt && <div className="mt-1 line-clamp-1 text-sm text-muted-foreground">{p.excerpt}</div>}
                  <div className="mt-1 flex gap-1">
                    {p.status === 'draft' ? <Badge variant="outline">Draft</Badge> : <Badge variant="secondary">Published</Badge>}
                    {p.authorName && <span className="text-xs text-muted-foreground">by {p.authorName}</span>}
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm md:table-cell">
                  {p.publishedAt ? fmtDateTime(p.publishedAt) : <span className="text-muted-foreground">Edited {fmtDateTime(p.updatedAt)}</span>}
                </TableCell>
                <TableCell>
                  {p.status === 'published' && (
                    <Button variant="ghost" size="icon" asChild>
                      <a href={`/blog/${p.slug}`} target="_blank" rel="noopener" aria-label={`View ${p.title} on the website`}><ExternalLink /></a>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Drafts are only visible here. Published posts appear on the blog, newest first.</p>
    </>
  );
}
