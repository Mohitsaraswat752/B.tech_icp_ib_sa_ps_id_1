const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');
export const API_BASE_URL =
  configuredApiUrl?.replace(/\/api\/v1$/i, '') || 'http://localhost:5000';

const TOKEN_KEY = 'devfolio_auth_token';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details: unknown;

  constructor(
    message: string,
    status = 500,
    code = 'API_ERROR',
    details: unknown = null
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuthRedirect?: boolean;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { body, headers, skipAuthRedirect = false, ...rest } = options;
  const token = getAuthToken();

  const mergedHeaders = new Headers(headers);
  if (body !== undefined && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token && !mergedHeaders.has('Authorization')) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  const url = path.startsWith('http')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const response = await fetch(url, {
    ...rest,
    headers: mergedHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && !skipAuthRedirect && typeof window !== 'undefined') {
    clearAuthToken();
    if (!window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
  }

  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errObj = (payload?.error || {}) as Record<string, unknown>;
    const message =
      (typeof errObj.message === 'string' && errObj.message) ||
      (typeof payload?.message === 'string' && payload.message) ||
      `Request failed with status ${response.status}`;
    const code =
      (typeof errObj.code === 'string' && errObj.code) || 'REQUEST_FAILED';

    throw new ApiClientError(message, response.status, code, errObj.details ?? null);
  }

  return payload as T;
}

export function buildSseUrl(path: string): string {
  const token = getAuthToken();
  const base = path.startsWith('http')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  if (!token) return base;
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}token=${encodeURIComponent(token)}`;
}
