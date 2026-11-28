// The browser never holds the API key. In development, the Vite dev-server
// proxy injects `X-API-Key` server-side (see vite.config.ts); in production the
// deployment gateway / reverse proxy must do the same. Anything compiled into
// the client bundle is public, so a `VITE_*` key is never used here.
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const hasJsonBody = typeof init.body === 'string';
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    // Prefer the API's `detail` message over a generic status string so the
    // error state shows the real cause (e.g. "Assignee not found").
    const body: { detail?: unknown } | null = await response.json().catch(() => null);
    const detail = body && typeof body.detail === 'string' ? body.detail.trim() : '';
    throw new Error(detail || `Request failed (status ${response.status})`);
  }
  return (await response.json()) as T;
}
