import { getFirebase } from './firebase';

const BASE_URL = process.env.NEXT_PUBLIC_ANALYTICS_API_URL ?? '';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Запрос к аналитическому API (FastAPI) с Firebase ID-токеном */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const user = getFirebase().auth.currentUser;
  if (user === null) throw new ApiError('Не авторизован', 401);

  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  if (!response.ok) throw new ApiError(`Ошибка API: ${response.status}`, response.status);
  if (response.status === 204) return undefined as unknown as T;
  return (await response.json()) as T;
}

/** Удаление аккаунта и всех данных пользователя (152-ФЗ). Эндпоинт — Этап 5. */
export function deleteAccount(): Promise<void> {
  return apiFetch<void>('/api/account', { method: 'DELETE' });
}
