import { FirebaseError } from 'firebase/app';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { getFirebase } from './firebase.ts';
import type { ListenEvent } from './listenTracker';

/**
 * Очередь событий прослушивания, устойчивая к обрывам соединения (ТЗ 4.2.1).
 *
 * Событие сначала сохраняется в IndexedDB и только потом отправляется в Firestore;
 * удаляется из очереди лишь после подтверждения сервера. Документ создаётся с id
 * события (UUID), поэтому повторная отправка безопасна — дубля не будет
 * (Security Rules разрешают «обновление» только идентичным документом).
 */

interface LumaEventsDB extends DBSchema {
  listens: {
    key: string;
    value: ListenEvent;
    indexes: { userId: string };
  };
}

const DB_NAME = 'luma-events';
const STORE = 'listens';
const BATCH_SIZE = 20;
const SEND_TIMEOUT_MS = 10_000;
/** События старше этого срока не отправляются (защита от бесконечных повторов) */
const MAX_AGE_MS = 14 * 24 * 3600 * 1000;
/** Ошибки, при которых повтор бессмысленен — событие отбрасывается */
const PERMANENT_CODES = new Set(['permission-denied', 'invalid-argument', 'failed-precondition']);

let dbPromise: Promise<IDBPDatabase<LumaEventsDB> | null> | null = null;
/** Запасной вариант, если IndexedDB недоступен (например, приватный режим) */
const memory = new Map<string, ListenEvent>();

function getDb(): Promise<IDBPDatabase<LumaEventsDB> | null> {
  if (dbPromise !== null) return dbPromise;
  const opened: Promise<IDBPDatabase<LumaEventsDB> | null> =
    typeof indexedDB === 'undefined'
      ? Promise.resolve(null)
      : openDB<LumaEventsDB>(DB_NAME, 1, {
          upgrade(db) {
            const store = db.createObjectStore(STORE, { keyPath: 'id' });
            store.createIndex('userId', 'userId');
          },
        }).catch(() => null);
  dbPromise = opened;
  return opened;
}

export async function enqueueListen(event: ListenEvent): Promise<void> {
  const db = await getDb();
  if (db !== null) {
    try {
      await db.put(STORE, event);
      return;
    } catch {
      // запись в IndexedDB не удалась — используем память
    }
  }
  memory.set(event.id, event);
}

async function pendingFor(uid: string, limit: number): Promise<ListenEvent[]> {
  const db = await getDb();
  const stored = db === null ? [] : await db.getAllFromIndex(STORE, 'userId', uid, limit).catch(() => []);
  const fromMemory = [...memory.values()].filter((e) => e.userId === uid);
  return [...stored, ...fromMemory].slice(0, limit);
}

async function removeEvents(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  for (const id of ids) memory.delete(id);
  if (db === null) return;
  const tx = db.transaction(STORE, 'readwrite');
  await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]).catch(() => undefined);
}

/** Удаление всех неотправленных событий пользователя (при удалении аккаунта) */
export async function clearEventsFor(uid: string): Promise<void> {
  const pending = await pendingFor(uid, Number.MAX_SAFE_INTEGER);
  await removeEvents(pending.map((e) => e.id));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function sendListen(event: ListenEvent): Promise<void> {
  const { db } = getFirebase();
  return setDoc(doc(db, 'listens', event.id), {
    userId: event.userId,
    trackId: event.trackId,
    startedAt: Timestamp.fromMillis(event.startedAtMs),
    listenedSec: event.listenedSec,
    completionPercent: event.completionPercent,
    isRepeat: event.isRepeat,
    skipped: event.skipped,
  });
}

const isPermanent = (error: unknown): boolean => error instanceof FirebaseError && PERMANENT_CODES.has(error.code);

let flushing = false;

/**
 * Отправляет накопленные события пользователя. Безопасно вызывать часто:
 * одновременно работает только одна отправка, без сети ничего не делает.
 */
export async function flushListens(uid: string): Promise<void> {
  if (flushing || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  flushing = true;
  try {
    for (;;) {
      const batch = await pendingFor(uid, BATCH_SIZE);
      if (batch.length === 0) return;

      const now = Date.now();
      const results = await Promise.allSettled(
        batch.map((event) =>
          now - event.startedAtMs > MAX_AGE_MS ? Promise.reject(new Error('expired')) : withTimeout(sendListen(event), SEND_TIMEOUT_MS),
        ),
      );

      const finished: string[] = [];
      let retryLater = false;
      results.forEach((result, index) => {
        const event = batch[index];
        if (event === undefined) return;
        if (result.status === 'fulfilled') {
          finished.push(event.id);
        } else if (isPermanent(result.reason) || (result.reason instanceof Error && result.reason.message === 'expired')) {
          finished.push(event.id); // повтор бессмысленен
        } else {
          retryLater = true;
        }
      });

      await removeEvents(finished);
      if (retryLater) return; // сеть/сервер недоступны — повторим позже
    }
  } finally {
    flushing = false;
  }
}
