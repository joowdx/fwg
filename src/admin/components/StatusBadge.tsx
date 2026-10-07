import { cn } from '@/admin/lib/utils';
import type { Status } from '@/admin/lib/types';

const STYLES: Record<Status, string> = {
  pending: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200',
  confirmed: 'bg-brand text-brand-ink',
  completed: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200',
  cancelled: 'bg-muted text-muted-foreground line-through',
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize', STYLES[status], className)}>{status}</span>;
}

export function StaffDot({ color, className }: { color?: string | null; className?: string }) {
  return <span className={cn('inline-block size-2.5 shrink-0 rounded-full', className)} style={{ background: color ?? '#a3a3a3' }} />;
}
