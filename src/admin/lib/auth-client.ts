import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({ basePath: '/api/auth' });

export type Me = { id: string; name: string; email: string; role: 'admin' | 'staff'; phone?: string | null; color?: string | null };
