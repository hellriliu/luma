import { ApiError, apiFetch } from './api';

/** Графики должны строиться не дольше 20 с (ТЗ 4.1.3) */
export const ANALYTICS_TIMEOUT_MS = 20_000;

export class AnalyticsTimeoutError extends Error {
  constructor() {
    super('analytics timeout');
    this.name = 'AnalyticsTimeoutError';
  }
}

// ---------- типы ответов ----------
export interface GenreStat {
  genre: string;
  count: number;
  minutes: number;
  share: number;
}

export interface ArtistStat {
  artistId: string;
  artistName: string;
  count: number;
  minutes: number;
}

export interface DayActivity {
  date: string;
  listens: number;
  minutes: number;
}

export interface HeatCell {
  weekday: number; // 0 = понедельник
  hour: number;
  count: number;
}

export interface ActivityData {
  byDay: DayActivity[];
  heatmap: HeatCell[];
}

export interface TasteProfile {
  genres: Record<string, number>;
  avgBpm: number;
  avgEnergy: number;
  avgDanceability: number;
  avgAcousticness: number;
}

export type RecommendationStrategy = 'personalized' | 'cold_start';

export interface RecommendationsData {
  trackIds: string[];
  strategy: RecommendationStrategy;
  profile: TasteProfile | null;
}

export interface Period {
  from: string; // YYYY-MM-DD
  to: string;
}

// ---------- разбор ответов (данные сервера не принимаются на веру) ----------
type Rec = Record<string, unknown>;
const isRec = (value: unknown): value is Rec => typeof value === 'object' && value !== null && !Array.isArray(value);
const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const records = (value: unknown): Rec[] => (Array.isArray(value) ? value.filter(isRec) : []);

export function parseGenres(raw: unknown): GenreStat[] {
  return records(raw).map((r) => ({ genre: str(r['genre']), count: num(r['count']), minutes: num(r['minutes']), share: num(r['share']) }));
}

export function parseArtists(raw: unknown): ArtistStat[] {
  return records(raw).map((r) => ({
    artistId: str(r['artistId']),
    artistName: str(r['artistName']),
    count: num(r['count']),
    minutes: num(r['minutes']),
  }));
}

export function parseActivity(raw: unknown): ActivityData {
  const data = isRec(raw) ? raw : {};
  return {
    byDay: records(data['byDay']).map((r) => ({ date: str(r['date']), listens: num(r['listens']), minutes: num(r['minutes']) })),
    heatmap: records(data['heatmap']).map((r) => ({ weekday: num(r['weekday']), hour: num(r['hour']), count: num(r['count']) })),
  };
}

function parseProfile(raw: unknown): TasteProfile | null {
  if (!isRec(raw)) return null;
  const genres: Record<string, number> = {};
  if (isRec(raw['genres'])) {
    for (const [name, share] of Object.entries(raw['genres'])) genres[name] = num(share);
  }
  return {
    genres,
    avgBpm: num(raw['avgBpm']),
    avgEnergy: num(raw['avgEnergy']),
    avgDanceability: num(raw['avgDanceability']),
    avgAcousticness: num(raw['avgAcousticness']),
  };
}

export function parseRecommendations(raw: unknown): RecommendationsData {
  const data = isRec(raw) ? raw : {};
  const ids = Array.isArray(data['trackIds']) ? data['trackIds'].filter((v): v is string => typeof v === 'string') : [];
  return {
    trackIds: ids,
    strategy: data['strategy'] === 'personalized' ? 'personalized' : 'cold_start',
    profile: parseProfile(data['profile']),
  };
}

// ---------- запросы ----------
async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ANALYTICS_TIMEOUT_MS);
  try {
    return await apiFetch<unknown>(path, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new AnalyticsTimeoutError();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Часовой пояс пользователя — по нему сервер считает дни и часы активности */
export const userTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const query = (period: Period): string =>
  new URLSearchParams({ from: period.from, to: period.to, tz: userTimeZone() }).toString();

export async function fetchGenreStats(period: Period): Promise<GenreStat[]> {
  return parseGenres(await request(`/api/stats/genres?${query(period)}`));
}

export async function fetchArtistStats(period: Period): Promise<ArtistStat[]> {
  return parseArtists(await request(`/api/stats/artists?${query(period)}`));
}

export async function fetchActivity(period: Period): Promise<ActivityData> {
  return parseActivity(await request(`/api/stats/activity?${query(period)}`));
}

/** Пересчитывает профиль и рекомендации на сервере и возвращает свежий результат */
export async function fetchRecommendations(): Promise<RecommendationsData> {
  return parseRecommendations(await request('/api/recommendations'));
}

export { ApiError };
