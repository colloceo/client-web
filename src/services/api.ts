import { config } from '../utils/config';

type RequestOptions = {
  method?: string;
  body?: any;
  token?: string | null;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 30000;
const UPLOAD_TIMEOUT_MS = 120000;

export class ApiError extends Error {
  status: number;
  body: any;
  isNetworkError: boolean;

  constructor(message: string, status: number, body: any, networkError = false) {
    super(message);
    this.status = status;
    this.body = body;
    this.isNetworkError = networkError;
  }
}

export function isNetworkError(error: any): boolean {
  if (!error) return false;
  if (error instanceof ApiError && error.isNetworkError) return true;
  const msg = String(error?.message ?? '').toLowerCase();
  return msg.includes('failed to fetch') || msg.includes('network error') || msg.includes('network request failed');
}

export function isAuthError(error: any): boolean {
  if (!error) return false;
  if (error instanceof ApiError) {
    return error.status === 401 || error.status === 403;
  }
  return false;
}

const getBaseHost = (): string => {
  if (import.meta.env.DEV) {
    return '/api';
  }
  const host = (config('FLEETBASE_HOST', 'https://api.silica.ke') as string).replace(/\/+$/, '');
  return host;
};

async function rawRequest(url: string, options: RequestOptions = {}) {
  const { method = 'GET', body, token, headers = {}, timeoutMs } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (!isFormData && body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    finalHeaders['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = timeoutMs ?? (isFormData ? UPLOAD_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    if (!response.ok) {
      const message =
        parsed?.message ||
        parsed?.error ||
        (Array.isArray(parsed?.errors) ? parsed.errors.join(', ') : null) ||
        `Request failed (${response.status})`;
      throw new ApiError(message, response.status, parsed);
    }

    return parsed;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 0, null, true);
    }
    throw new ApiError(err?.message || 'Network error', 0, null, true);
  } finally {
    clearTimeout(timer);
  }
}

export function portalRequest(endpoint: string, options: RequestOptions = {}) {
  const clean = endpoint.replace(/^\/+/, '');
  return rawRequest(`${getBaseHost()}/customer-portal/int/v1/${clean}`, options);
}

export function coreIntRequest(endpoint: string, options: RequestOptions = {}) {
  const clean = endpoint.replace(/^\/+/, '');
  return rawRequest(`${getBaseHost()}/int/v1/${clean}`, options);
}
