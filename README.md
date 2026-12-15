# LUMA — интеллектуальная музыкальная платформа

Веб-версия десктопного приложения `luma.py` (дизайн и логика сохранены) с каталогом, плейлистами,
поиском, аналитикой прослушиваний, персональными рекомендациями и админ-панелью.

## Возможности

- **Слушателю:** каталог с ленивой подгрузкой, поиск (название, исполнитель, альбом, жанр), страницы трека,
  исполнителя и альбома, глобальный плеер без прерывания при навигации (shuffle, repeat), избранное и плейлисты,
  история прослушиваний, статистика с графиками, рекомендации «Luma под вас».
- **Аналитика:** запись событий прослушивания с очередью в IndexedDB (устойчива к обрывам сети),
  профиль вкуса, K-Means, рекомендации (content-based, косинусное сходство, холодный старт).
- **Администратору:** модерация треков, исполнителей, альбомов, загрузка MP3 и обложек с чтением ID3-тегов,
  управление пользователями (блокировка, роли), мониторинг (счётчики, ошибки).

## Архитектура

```
Браузер: Next.js (SSR-оболочка) + React + Redux Toolkit + React Router + MUI/SASS
   │  Firebase SDK ── Auth / Firestore / Storage ── защищено Security Rules (user/admin)
   │  REST + Bearer <Firebase ID token>
   ▼
Аналитика: FastAPI + scikit-learn/pandas/numpy ── Firebase Admin SDK ──► Firestore
```

Next.js отдаёт SSR-оболочку и страницы `/login`, `/register`; остальные маршруты обслуживает
React Router внутри catch-all `app/[[...slug]]` (подробности: `docs/ARCHITECTURE.md`, `docs/STAGE2.md`).

## Структура репозитория

```
frontend/    сайт (Next.js, TypeScript strict)
analytics/   аналитический API (Python, FastAPI)
firebase/    Security Rules, индексы, тесты правил, seed-скрипт, бэкапы
docs/        документация по этапам, деплой, бэкапы, чек-лист ТЗ
```

## Требования

| Что | Версия | Зачем |
|---|---|---|
| Node.js | 20+ (рекомендуется 22 LTS) | сайт, Firebase CLI, seed |
| Python | 3.10+ (рекомендуется 3.12) | аналитика |
| Firebase CLI | `npm i -g firebase-tools` | деплой правил, эмуляторы |
| Java | 11+ | только для эмуляторов Firebase и тестов правил |

## Быстрый старт с реальным проектом Firebase

1. В консоли Firebase создайте проект, включите **Authentication** (Email/Password) и **Firestore**
   (Storage — по желанию, нужен для загрузки MP3).
2. Зарегистрируйте веб-приложение и перенесите значения конфигурации в `frontend/.env.local`
   (шаблон — `frontend/.env.example`).
3. Задеплойте правила и индексы:
   ```bash
   cd firebase
   firebase use ВАШ_PROJECT_ID
   firebase deploy --only firestore:rules,firestore:indexes
   ```
4. Запустите сайт:
   ```bash
   cd frontend && npm install && npm run dev      # http://localhost:3000
   ```
5. Тестовые данные и первый администратор (нужен ключ сервисного аккаунта, **не добавлять в Git**):
   ```bash
   cd firebase/seed && npm install
   # PowerShell: $env:GOOGLE_APPLICATION_CREDENTIALS="C:\путь\key.json"; $env:FIREBASE_PROJECT_ID="ВАШ_ID"
   node seed.mjs data --no-audio          # каталог; звук синтезируется в браузере (Storage не нужен)
   node seed.mjs admin ваш@email          # роль admin (затем выйти и войти заново)
   ```
6. Аналитика (для статистики, рекомендаций и мониторинга):
   ```bash
   cd analytics
   python -m venv .venv && .venv\Scripts\Activate.ps1      # Linux/macOS: source .venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env                                    # впишите FIREBASE_PROJECT_ID
   uvicorn app.main:app --reload --port 8000               # http://localhost:8000/docs
   ```
   и в `frontend/.env.local`: `NEXT_PUBLIC_ANALYTICS_API_URL=http://localhost:8000`.

## Запуск без облака (эмуляторы)

```bash
cd firebase && firebase emulators:start        # Auth 9099, Firestore 8080, Storage 9199, UI 4000
```
В `frontend/.env.local` поставьте `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true`. Тестовые данные —
см. `docs/STAGE3.md` (переменные `*_EMULATOR_HOST`).

## Переменные окружения

**frontend/.env.local** (значения — из консоли Firebase; не секретны, но в Git не коммитятся)

| Переменная | Назначение |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | конфигурация веб-приложения Firebase |
| `NEXT_PUBLIC_ANALYTICS_API_URL` | адрес аналитического API (в проде только `https://`) |
| `NEXT_PUBLIC_USE_FIREBASE_EMULATORS` | `true` — подключаться к локальным эмуляторам |

Переменные `NEXT_PUBLIC_*` вшиваются в сайт при **сборке**: после изменения нужен перезапуск `npm run dev` или новая сборка.

**analytics/.env** (секретов нет: доступ к Firebase — через ключ сервисного аккаунта или Workload Identity)

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `GOOGLE_APPLICATION_CREDENTIALS` | — | путь к ключу сервисного аккаунта (локально; в Cloud Run не нужен) |
| `FIREBASE_PROJECT_ID` | — | идентификатор проекта |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | разрешённые origin через запятую |
| `COLD_START_MIN_LISTENS` | 10 | прослушиваний для персональных рекомендаций |
| `RECOMMENDATIONS_SIZE` | 30 | размер «Luma под вас» |
| `KMEANS_K_MIN`, `KMEANS_K_MAX` | 2, 8 | диапазон k для K-Means |

## Тесты

| Что | Команда | Содержимое |
|---|---|---|
| Сайт | `cd frontend && npm test` | палитра SASS/TS, поисковые ключи, трекер прослушиваний, периоды, админ-хелперы |
| Типы | `cd frontend && npm run typecheck` | TypeScript strict |
| Аналитика | `cd analytics && python -m pytest` | профиль, рекомендации, K-Means, статистика, HTTP-слой и роли |
| Правила безопасности | `cd firebase && firebase emulators:exec --only firestore,storage --project demo-luma "npm --prefix tests test"` (один раз `cd tests && npm install`) | роли, доступ к чужим данным, валидация, идемпотентность `listens`, Storage |

CI (`.github/workflows/ci.yml`) запускает все четыре набора при каждом push.

## Деплой, бэкапы, соответствие ТЗ

- Публикация по HTTPS (Cloud Run / Vercel): `docs/DEPLOY.md`
- Резервное копирование и восстановление Firestore: `docs/BACKUP.md`
- Чек-лист соответствия ТЗ с честными статусами: `docs/COMPLIANCE.md`
- Подробности по этапам: `docs/STAGE2.md` … `docs/STAGE7.md`

## Безопасность в двух словах

- Пароли хранит и хеширует Firebase Auth; в Firestore — минимум данных, при регистрации обязательно согласие на обработку ПДн.
- Правила Firestore/Storage: чужие данные недоступны, роль и блокировка меняются только админом, прослушивания неизменяемы.
- Все секреты — только в переменных окружения; `.env.local` и ключи сервисных аккаунтов в `.gitignore`.
- Аналитический API проверяет Firebase ID-токен; роль берётся из Firestore, поэтому блокировка действует сразу.
- Заголовки HSTS, `nosniff`, ограничение CORS списком origin.
