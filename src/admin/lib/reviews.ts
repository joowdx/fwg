import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, errorText } from '@/admin/lib/api';

export type Testimonial = {
  id: string; quote: string; name: string; role: string | null; rating: number | null;
  featured: boolean; published: boolean; sort: number;
};
export type Faq = { id: string; question: string; answer: string; published: boolean; sort: number };

// A hand-ordered admin list (`/admin/<path>`): load, move rows, quick-toggle fields, delete. Changes show at once.
export function useOrderedList<T extends { id: string }>(path: string) {
  const qc = useQueryClient();
  const key = [path];
  const query = useQuery({ queryKey: key, queryFn: () => api<T[]>(`/admin/${path}`) });
  const rows = query.data ?? [];
  const settle = { onError: (e: unknown) => toast.error(errorText(e)), onSettled: () => qc.invalidateQueries({ queryKey: key }) };

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api(`/admin/${path}/order`, { body: { ids } }),
    onMutate: (ids) => qc.setQueryData<T[]>(key, (old) => ids.map((id) => old!.find((r) => r.id === id)!)),
    ...settle,
  });
  const patch = useMutation({
    mutationFn: ({ id, ...body }: Partial<T> & { id: string }) => api<T>(`/admin/${path}/${id}`, { method: 'PATCH', body }),
    onMutate: ({ id, ...body }) => qc.setQueryData<T[]>(key, (old) => old?.map((r) => (r.id === id ? { ...r, ...body } : r))),
    ...settle,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/${path}/${id}`, { method: 'DELETE' }),
    onMutate: (id) => qc.setQueryData<T[]>(key, (old) => old?.filter((r) => r.id !== id)),
    ...settle,
  });
  const save = useMutation({
    mutationFn: ({ id, ...body }: Partial<T>) => (id ? api<T>(`/admin/${path}/${id}`, { method: 'PATCH', body }) : api<T>(`/admin/${path}`, { body })),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const move = (i: number, by: -1 | 1) => {
    const ids = rows.map((r) => r.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    reorder.mutate(ids);
  };
  return { rows, isPending: query.isPending, move, patch: patch.mutate, remove: remove.mutate, save };
}
