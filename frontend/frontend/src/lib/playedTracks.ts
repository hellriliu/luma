/**
 * Какие треки пользователь уже слушал (для флага isRepeat). Хранится в localStorage
 * отдельно для каждого пользователя, не более 500 последних треков.
 */
const MAX_TRACKS = 500;
const cache = new Map<string, string[]>();

const key = (uid: string): string => `luma:played:${uid}`;

function load(uid: string): string[] {
  const cached = cache.get(uid);
  if (cached !== undefined) return cached;
  let list: string[] = [];
  try {
    const raw = localStorage.getItem(key(uid));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) list = parsed.filter((v): v is string => typeof v === 'string');
  } catch {
    // localStorage недоступен или повреждён — считаем историю пустой
  }
  cache.set(uid, list);
  return list;
}

export function hasPlayed(uid: string, trackId: string): boolean {
  return load(uid).includes(trackId);
}

export function markPlayed(uid: string, trackId: string): void {
  const list = load(uid).filter((id) => id !== trackId);
  list.push(trackId);
  const trimmed = list.slice(-MAX_TRACKS);
  cache.set(uid, trimmed);
  try {
    localStorage.setItem(key(uid), JSON.stringify(trimmed));
  } catch {
    // не критично: останется только кэш в памяти
  }
}

export function clearPlayed(uid: string): void {
  cache.delete(uid);
  try {
    localStorage.removeItem(key(uid));
  } catch {
    // ignore
  }
}
