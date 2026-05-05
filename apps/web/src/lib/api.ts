const TOKEN_KEY = 'mcpbr_token';

export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  const envUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (envUrl) {
    return `${envUrl.replace(/\/$/, '')}${p}`;
  }
  if (import.meta.env.DEV) {
    return `/api-proxy${p}`;
  }
  return p;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function api<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(apiUrl(path), { ...init, headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `${res.status} ${res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
