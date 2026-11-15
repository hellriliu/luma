# LUMA — архитектура (Этап 1)

```
Браузер (Next.js SSR-оболочка + React/Redux/React Router)
   │  Firebase SDK (Auth, Firestore, Storage) ── защищено Security Rules
   │  REST + Bearer <Firebase ID token> ───────► FastAPI (analytics)
   │                                                │ Firebase Admin SDK
   └──────────────────────────────────────────────► Firestore / Storage
```

## Next.js и React Router

Next.js App Router отдаёт SSR-оболочку: `layout.tsx`, провайдеры, meta,
страницы `/login` и `/register`. Всё остальное идёт в catch-all
`app/[[...slug]]/page.tsx`, который подгружает клиентское приложение через
`next/dynamic` с `ssr: false`; внутри живёт `react-router-dom`.

Почему так:
- глобальный плеер и Redux-стор живут выше роутера и не пересоздаются при
  навигации, поэтому музыка не прерывается;
- SSR и code splitting ускоряют первую отрисовку, внутренние переходы мгновенные;
- нет двух роутеров на одних URL: Next знает только `/login`, `/register`
  и catch-all.

Минус: внутренние страницы не индексируются как SSR. Для закрытого
приложения за логином это допустимо; `<Helmet>` закрывает требование по meta.

## Поток события прослушивания

плеер → `eventQueue` (IndexedDB) → `setDoc(listens/{uuid})` → при ошибке сети
остаётся в очереди → повтор по событию `online` и по таймеру.

## REST API (FastAPI), все запросы с ID-токеном

| Метод и путь | Доступ | Назначение |
|---|---|---|
| POST /api/profile/rebuild | user | пересчёт профиля |
| GET /api/recommendations | user | рекомендации («Luma под вас») |
| POST /api/cluster/run | admin | K-Means |
| GET /api/stats/genres, /artists, /activity?from=&to= | user | данные графиков |
| GET /api/admin/monitoring | admin | счётчики |
| DELETE /api/account | user | удаление аккаунта и данных |

## Redux Toolkit slices

auth, player (очередь, текущий трек, isPlaying, volume, shuffle, repeat),
library (плейлисты, лайки), search, stats, ui (размеры панелей, drawers).

## Маршруты

| Маршрут | Доступ |
|---|---|
| /login, /register | публичные |
| /, /search, /track/:id, /artist/:id, /album/:id, /playlist/:id, /favorites, /history, /stats, /recommendations, /profile | RequireAuth |
| /admin, /admin/tracks, /admin/users, /admin/monitoring | RequireAdmin |
| * | 404 |

## Допущения

1. Next.js 14 (App Router), React 18, react-helmet-async вместо react-helmet.
2. Каталог доступен только после входа.
3. Поиск через поле searchKeywords (префиксы слов, нижний регистр) и array-contains.
4. Добавлены поля: users.consentAt, users.favoriteGenre, tracks.searchKeywords,
   tracks.createdAt, коллекция errors.
5. profile, clusterId, recommendations, playsCount пишет только FastAPI (Admin SDK).
6. Доп. эндпоинты: DELETE /api/account, GET /api/admin/monitoring.
7. listens: id = клиентский UUID, повторная отправка идемпотентна.
8. Блокировка проверяется в правилах через чтение users/{uid}.
9. Хостинг: Cloud Run (frontend, analytics) + Firebase.
10. ID3 при загрузке MP3 читает music-metadata в браузере.
