# Публикация по HTTPS

> Команды ниже составлены по документации Google Cloud и Vercel; я не мог выполнить их в вашем проекте.
> При расхождении (названия флагов, интерфейс консоли) сверяйтесь с актуальной документацией.
> Облачные сервисы Cloud Run, Cloud Build, Artifact Registry и Cloud Scheduler требуют, чтобы проект Firebase
> был на тарифе **Blaze** (оплата по факту использования, есть бесплатные квоты). Сразу настройте бюджетное
> оповещение: консоль Google Cloud → Billing → Budgets & alerts.

Схема: **сайт** (Vercel или Cloud Run) + **аналитический API** (Cloud Run) + **Firebase** (Auth, Firestore, Storage).
HTTPS и сертификаты предоставляют Vercel и Cloud Run автоматически; заголовок HSTS выставляют и сайт
(`frontend/next.config.mjs`), и API (`analytics/app/main.py`).

## 0. Подготовка

```bash
npm install -g firebase-tools
firebase login
gcloud auth login            # установите Google Cloud SDK: https://cloud.google.com/sdk
gcloud config set project ВАШ_PROJECT_ID
cd firebase
firebase deploy --only firestore:rules,firestore:indexes      # + ,storage если включён Storage
```

## 1. Аналитический API → Cloud Run

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
cd analytics
gcloud run deploy luma-analytics \
  --source . \
  --region europe-west1 \
  --allow-unauthenticated \
  --set-env-vars "FIREBASE_PROJECT_ID=ВАШ_PROJECT_ID,CORS_ALLOWED_ORIGINS=https://ваш-сайт.example"
```

- `--allow-unauthenticated` нужен потому, что авторизацию выполняет сам API (Firebase ID-токен);
  без токена все эндпоинты, кроме `/healthz`, вернут 401.
- Несколько адресов в `CORS_ALLOWED_ORIGINS` через запятую: используйте альтернативный разделитель,
  например `--set-env-vars "^@^FIREBASE_PROJECT_ID=...@CORS_ALLOWED_ORIGINS=https://a.example,https://b.example"`.
- Доступ сервиса к Firebase — через сервисный аккаунт Cloud Run (ключ-файл **не нужен**):
  ```bash
  PN=$(gcloud projects describe ВАШ_PROJECT_ID --format='value(projectNumber)')
  SA="${PN}-compute@developer.gserviceaccount.com"
  gcloud projects add-iam-policy-binding ВАШ_PROJECT_ID --member="serviceAccount:$SA" --role=roles/datastore.user
  gcloud projects add-iam-policy-binding ВАШ_PROJECT_ID --member="serviceAccount:$SA" --role=roles/firebaseauth.admin
  ```
  (`datastore.user` — чтение и запись Firestore, `firebaseauth.admin` — удаление учётной записи при удалении аккаунта.
  В PowerShell: `$PN = gcloud projects describe ... --format='value(projectNumber)'`, `$SA = "$PN-compute@developer.gserviceaccount.com"`.)
- Проверка: `curl https://АДРЕС_СЕРВИСА/healthz` → `{"status":"ok"}`.
  Адрес вида `https://luma-analytics-xxxx-ew.a.run.app` понадобится для сайта.

## 2. Сайт

### Вариант А: Vercel (проще)
1. vercel.com → **Add New → Project** → выберите репозиторий.
2. **Root Directory:** `frontend`.
3. **Environment Variables:** все `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_ANALYTICS_API_URL` (адрес из шага 1),
   `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=false`.
4. **Deploy.** Сайт получит HTTPS-адрес `*.vercel.app`; свой домен подключается в **Settings → Domains**.
5. Если сборка падает из-за версии Node: **Settings → General → Node.js Version** → 22.x.

### Вариант Б: Cloud Run (всё в одном месте)
```bash
gcloud artifacts repositories create luma --repository-format=docker --location=europe-west1
cd frontend
gcloud builds submit --config cloudbuild.yaml --substitutions=\
_FIREBASE_API_KEY=...,_FIREBASE_AUTH_DOMAIN=...,_FIREBASE_PROJECT_ID=...,\
_FIREBASE_STORAGE_BUCKET=...,_FIREBASE_MESSAGING_SENDER_ID=...,_FIREBASE_APP_ID=...,\
_ANALYTICS_API_URL=https://АДРЕС_АНАЛИТИКИ
```
Значения `NEXT_PUBLIC_*` вшиваются в сайт при сборке, поэтому при их смене сборку нужно повторить.

## 3. Связать части между собой

1. **Firebase → Authentication → Settings → Authorized domains:** добавьте домен сайта
   (иначе вход выдаст `auth/unauthorized-domain`).
2. **CORS аналитики:** в `CORS_ALLOWED_ORIGINS` должен быть точный адрес сайта (с `https://`, без слэша в конце):
   ```bash
   gcloud run services update luma-analytics --region europe-west1 \
     --update-env-vars "CORS_ALLOWED_ORIGINS=https://ваш-сайт.example"
   ```
3. Если адрес аналитики менялся — пересоберите сайт с новым `NEXT_PUBLIC_ANALYTICS_API_URL`.
4. Свой домен: Vercel — Settings → Domains; Cloud Run — `gcloud beta run domain-mappings create --service luma-web --domain ваш-домен --region europe-west1`
   (сертификат выпускается автоматически).

## 4. Проверка после публикации

```bash
curl -I https://ваш-сайт.example          # заголовок strict-transport-security
curl -I https://АДРЕС_АНАЛИТИКИ/healthz   # то же + 200
```
Затем в браузере: регистрация → вход → каталог → поиск → лайк → плейлист → прослушивание → `/history` → `/stats` →
`/recommendations`; под администратором — `/admin`. В DevTools (F12) → Network не должно быть ошибок CORS.

## 5. Безопасность в проде

- `NEXT_PUBLIC_USE_FIREBASE_EMULATORS` должен быть `false`.
- Ключ сервисного аккаунта в облако не загружается (используется Workload Identity); файл ключа не в Git.
- Первого администратора создаёт скрипт `firebase/seed` (`node seed.mjs admin email`) с локального компьютера.
- Для `cluster/run` (читает всю коллекцию `listens`) настройте запуск вручную или по расписанию, но не на каждый запрос.
- Следите за расходами: оповещения по бюджету; при необходимости ограничьте `--max-instances` у сервисов Cloud Run.
- Холодный старт Cloud Run (первый запрос после простоя до нескольких секунд) можно убрать флагом `--min-instances=1` (платно).
