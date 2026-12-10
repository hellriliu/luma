# Этап 5: сбор событий и аналитический модуль (Python)

## Что сделано

### Сбор событий (frontend)
- `ListenTracker` — учёт одного прослушивания: время считается по приращениям
  позиции воспроизведения, перемотка не засчитывается.
- Одно прослушивание = один документ `listens`: `userId, trackId, startedAt,
  listenedSec, completionPercent, isRepeat, skipped`. Запись создаётся при окончании трека,
  переключении (skip, next, prev, новая очередь), выходе из аккаунта и закрытии вкладки.
- **Устойчивость к обрывам связи (ТЗ 4.2.1)**: событие сначала попадает в IndexedDB,
  затем отправляется в Firestore и удаляется из очереди только после подтверждения.
  Повторная отправка — по таймеру (30 с), при восстановлении сети и при следующем входе.
  id документа = UUID события, поэтому повтор не создаёт дубль.
  Запасной вариант без IndexedDB — очередь в памяти.
- Закрытие вкладки: незавершённое прослушивание синхронно сохраняется в localStorage
  и отправляется при следующем запуске.
- Удаление аккаунта очищает локальную очередь и историю повторов.

**Правила учёта**
- Прослушивание короче 1 с не записывается.
- `skipped = true`, если трек оборван (не дослушан до конца) раньше 30% длительности.
- `isRepeat = true`, если пользователь уже слушал этот трек раньше (список хранится локально, до 500 треков).
- Лайки и добавления в плейлисты отдельными событиями не пишутся: аналитика
  читает их из плейлистов (`isSystem` = избранное). Время лайка не сохраняется.

### Аналитический модуль (`analytics/`, FastAPI)
| Эндпоинт | Доступ | Что делает |
|---|---|---|
| `POST /api/profile/rebuild` | user | пересчёт профиля вкуса → `users.profile` |
| `GET /api/recommendations` | user | рекомендации → `recommendations/{uid}` |
| `POST /api/cluster/run` | admin | K-Means треков и пользователей, пересчёт `playsCount` |
| `GET /api/stats/genres` `/artists` `/activity` | user | данные для графиков (свои прослушивания) |
| `GET /api/admin/monitoring` | admin | счётчики для админ-панели |
| `DELETE /api/account` | user | удаление данных и учётной записи |
| `GET /healthz` | — | проверка работоспособности |

Параметры статистики: `from`, `to` (YYYY-MM-DD, включительно; по умолчанию последние 30 дней,
не более 366), `tz` (например `Europe/Riga`).

**Алгоритмы**
- *Профиль*: вес трека = сумма (процент дослушивания / 100) по прослушиваниям
  + 2.0 за лайк (избранное) или +0.5 за наличие в другом плейлисте. Профиль — доли жанров
  и средние BPM / energy / danceability / acousticness с этими весами.
- *Рекомендации*: косинусное сходство вектора профиля и векторов треков (BPM, energy,
  danceability, acousticness + one-hot жанра), уже встречавшиеся треки исключаются.
- *Холодный старт*: если «настоящих» прослушиваний (без пропусков) меньше
  `COLD_START_MIN_LISTENS` (по умолчанию 10) — популярные треки любимого жанра из
  регистрации, затем остальные популярные.
- *K-Means*: `StandardScaler`, k от `KMEANS_K_MIN` до `KMEANS_K_MAX` выбирается по silhouette score.
  `clusterId` пишется в `tracks` и `users`.
- Безопасность: проверка Firebase ID-токена, роль и блокировка берутся из Firestore
  (заблокированный пользователь теряет доступ сразу), CORS по списку origin, HSTS,
  внутренние ошибки наружу не раскрываются.

## Как проверить

### 1. Запустить аналитику (Windows, PowerShell)
Нужен Python 3.10+ (рекомендуется 3.12): `python --version`.
```powershell
cd C:\projects\luma\analytics
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```
В `.env` впишите `FIREBASE_PROJECT_ID=luma-315d2`. Ключ сервисного аккаунта (тот же файл, что для seed):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "C:\projects\luma-key.json"
uvicorn app.main:app --reload --port 8000
```
Откройте http://localhost:8000/docs — интерактивная документация.
Если `Activate.ps1` запрещён: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### 2. Тесты алгоритмов
```powershell
cd C:\projects\luma\analytics
python -m pytest
```

### 3. Событие прослушивания на сайте
1. Обновите тестовые треки со звуком, который синтезируется в браузере (Storage не нужен):
   `node seed.mjs data --no-audio` (из `firebase\seed`, переменные — как в docs/STAGE3.md).
2. В `frontend\.env.local` укажите `NEXT_PUBLIC_ANALYTICS_API_URL=http://localhost:8000`,
   перезапустите `npm run dev`.
3. Включите трек, дослушайте до конца или переключите на другой.
4. В консоли Firebase: **Firestore → Data → listens** — появился документ.
   Откройте `/history` — прослушивание в списке.
5. **Проверка устойчивости**: в DevTools (F12) → Network → «Offline», послушайте треки,
   затем верните «No throttling» — события отправятся сами (смотрите `listens`).
   Данные очереди: DevTools → Application → IndexedDB → `luma-events`.

### 4. Вызов API вручную
Получите токен (API key — значение `NEXT_PUBLIC_FIREBASE_API_KEY`):
```powershell
python scripts\get_id_token.py ВАШ_API_KEY ваш@email ваш_пароль
```
В http://localhost:8000/docs нажмите **Authorize** и вставьте токен, либо:
```powershell
$t = "ВСТАВЬТЕ_ТОКЕН"
Invoke-RestMethod http://localhost:8000/api/recommendations -Headers @{ Authorization = "Bearer $t" }
Invoke-RestMethod -Method Post http://localhost:8000/api/profile/rebuild -Headers @{ Authorization = "Bearer $t" }
Invoke-RestMethod "http://localhost:8000/api/stats/genres?tz=Europe/Riga" -Headers @{ Authorization = "Bearer $t" }
```
Для `cluster/run` и `admin/monitoring` сначала сделайте себя администратором:
`node seed.mjs admin ваш@email` и получите новый токен.

## Ограничения и допущения
1. `cluster/run` читает всю коллекцию `listens` — это пакетная операция для админа
   (вручную или по расписанию), не вызывать на каждый запрос.
2. `playsCount` пересчитывается при `cluster/run` (клиентам писать это поле запрещено правилами).
3. Рекомендации считаются при каждом `GET /api/recommendations` (без кэша), профиль — по последним 1000 прослушиваниям.
4. Статистика — только по собственным прослушиваниям пользователя; общие числа — в `admin/monitoring`.
5. Для `GET /api/admin/monitoring` и `cluster/run` нужны обычные индексы Firestore из `firestore.indexes.json`.
6. Демо-звук (`demo:…`) — средство проверки; в рабочем проекте треки загружаются админкой (Этап 7).
7. Python-сервис не публикуется на Vercel; развёртывание (Cloud Run, HTTPS) — Этап 8.
