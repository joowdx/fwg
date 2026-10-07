import type { ReactNode } from 'react';

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (children == null || children === false || children === '') return null;
  return <p id={id} role="alert" className="text-sm text-destructive">{children}</p>;
}
