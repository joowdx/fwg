// Fetch wrapper for the JSON API. Errors carry the server message and per-field errors.
export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string[]>) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body ? 'POST' : 'GET'),
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; details?: Record<string, string[]> };
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('fw:signed-out'));
    const fields = res.status === 422 ? data.details : undefined;
    throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`, fields);
  }
  return data as T;
}

export const qs = (params: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const errorText = (err: unknown) => {
  if (err instanceof ApiError && err.fields) {
    const first = Object.entries(err.fields)[0];
    if (first) return `${first[0]}: ${first[1][0]}`;
  }
  return err instanceof Error ? err.message : 'Something went wrong';
};
