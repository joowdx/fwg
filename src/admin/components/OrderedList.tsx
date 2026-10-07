import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/admin/components/ui/alert-dialog';
import { Button } from '@/admin/components/ui/button';

// Card list with move up/down, edit and delete on each row.
export function OrderedList<T extends { id: string }>({ rows, isPending, empty, label, move, onEdit, onDelete, children }: {
  rows: T[]; isPending: boolean; empty: string; label: (row: T) => string;
  move: (i: number, by: -1 | 1) => void; onEdit: (row: T) => void; onDelete: (row: T) => void; children: (row: T) => ReactNode;
}) {
  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (!rows.length) return <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid gap-3">
      {rows.map((row, i) => (
        <li key={row.id} className="flex gap-2 rounded-xl border bg-card p-3 sm:gap-3 sm:p-4">
          <div className="flex flex-col">
            <Button variant="ghost" size="icon" className="size-8" aria-label={`Move ${label(row)} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
            <Button variant="ghost" size="icon" className="size-8" aria-label={`Move ${label(row)} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
          </div>
          <div className="min-w-0 flex-1">{children(row)}</div>
          <div className="flex flex-col gap-1 sm:flex-row">
            <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${label(row)}`} onClick={() => onEdit(row)}><Pencil /></Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="size-8 text-destructive" aria-label={`Delete ${label(row)}`}><Trash2 /></Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this?</AlertDialogTitle>
                  <AlertDialogDescription>“{label(row)}” is removed from the website. To hide it for a while, turn it off instead.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onDelete(row)}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </li>
      ))}
    </ul>
  );
}
