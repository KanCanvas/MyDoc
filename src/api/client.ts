import { API_BASE_URL, API_MIN_INTERVAL_MS } from '../config/api';
import type { ApiEnvelope } from './types';

type Query = Record<string, string | number | boolean | null | undefined>;

let queue: Promise<void> = Promise.resolve();
let lastRequestAt = 0;
let apiToken = '';

export function setApiToken(token: string): void {
  apiToken = token.trim();
  invalidateCache();
}

export function ensureApiToken(token: string): void {
  const next = token.trim();
  if (apiToken === next) return;
  setApiToken(next);
}

const cache = new Map<string, { expires: number; value: ApiEnvelope<unknown> }>();
const CACHE_MS = 20_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt === 0 ? 0 : API_MIN_INTERVAL_MS - (Date.now() - lastRequestAt);
    if (wait > 0) await sleep(wait);
    try {
      return await job();
    } finally {
      lastRequestAt = Date.now();
    }
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function toQuery(params: Query = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.includes(prefix)) cache.delete(key);
  }
}

async function execute<T>(
  path: string,
  init?: RequestInit,
  fresh = false,
): Promise<ApiEnvelope<T>> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const url = new URL(path.replace(/^\//, ''), API_BASE_URL).toString();
  const cacheKey = `${method} ${url}`;

  if (method === 'GET' && !fresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expires > Date.now()) {
      return cached.value as ApiEnvelope<T>;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      method,
      headers: {
        Accept: 'application/json',
        Authorization: apiToken,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error('Нет соединения с сервером MyDoc. Проверьте интернет.');
  }

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    body = null;
  }

  if (!response.ok && !body) {
    throw new Error(httpMessage(response.status));
  }

  if (!body || typeof body.IsSuccess !== 'boolean') {
    throw new Error(httpMessage(response.status));
  }

  if (!response.ok || !body.IsSuccess) {
    throw new Error(body.Error || httpMessage(response.status));
  }

  if (method === 'GET') {
    cache.set(cacheKey, { expires: Date.now() + CACHE_MS, value: body });
  }

  return body;
}

function httpMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Токен не принят. Проверьте авторизацию.';
    case 403:
      return 'Нет доступных филиалов для этого токена.';
    case 404:
      return 'Данные не найдены или нет прав на просмотр.';
    case 405:
      return 'Метод запроса не поддерживается.';
    case 500:
      return 'Ошибка сервера MyDoc.';
    default:
      return `Сервер ответил с кодом ${status}.`;
  }
}

export function apiGet<T>(
  path: string,
  params?: Query,
  fresh = false,
): Promise<ApiEnvelope<T>> {
  const requestPath = `${path}${toQuery(params)}`;
  if (!fresh) {
    const url = new URL(requestPath.replace(/^\//, ''), API_BASE_URL).toString();
    const cached = cache.get(`GET ${url}`);
    if (cached && cached.expires > Date.now()) {
      return Promise.resolve(cached.value as ApiEnvelope<T>);
    }
  }
  return enqueue(() => execute<T>(requestPath, undefined, fresh));
}

export function apiPost<T>(path: string, payload: unknown): Promise<ApiEnvelope<T>> {
  invalidateCache(path);
  return enqueue(() =>
    execute<T>(path, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  );
}

export function apiDelete<T>(path: string, params?: Query): Promise<ApiEnvelope<T>> {
  invalidateCache('appointments');
  invalidateCache('journal');
  return enqueue(() => execute<T>(`${path}${toQuery(params)}`, { method: 'DELETE' }));
}
