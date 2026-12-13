import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getFirebase } from './firebase';

/** Отправка ошибок клиента в коллекцию errors для мониторинга (ТЗ, админ-панель). */
const DEDUP_WINDOW_MS = 30_000;
const MIN_INTERVAL_MS = 2_000;
const MAX_PER_SESSION = 50;

let lastMessage = '';
let lastAt = 0;
let sent = 0;

/** Шум браузера, который не стоит записывать */
const IGNORED = ['ResizeObserver', 'Script error'];

export function reportClientError(userId: string, error: unknown, route: string): void {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : 'Unknown error';
  const message = raw.slice(0, 500) || 'Unknown error';
  if (IGNORED.some((part) => message.includes(part))) return;

  const now = Date.now();
  if (sent >= MAX_PER_SESSION) return;
  if (message === lastMessage && now - lastAt < DEDUP_WINDOW_MS) return;
  if (now - lastAt < MIN_INTERVAL_MS) return;
  lastMessage = message;
  lastAt = now;
  sent += 1;

  try {
    void addDoc(collection(getFirebase().db, 'errors'), {
      userId,
      message,
      route: route.slice(0, 200),
      createdAt: serverTimestamp(),
    }).catch(() => undefined);
  } catch {
    // мониторинг не должен ломать приложение
  }
}
