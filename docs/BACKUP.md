# Резервное копирование и восстановление Firestore

> Команды составлены по документации Google Cloud и **не выполнялись в вашем проекте**; перед внедрением
> проверьте их на тестовом проекте. Cloud Scheduler и Cloud Storage требуют тарифа **Blaze**.

Что защищаем:

| Данные | Где | Как копируем |
|---|---|---|
| Каталог, пользователи, плейлисты, прослушивания, рекомендации | Firestore | ежедневный экспорт в Cloud Storage (ниже) |
| Аудио и обложки | Firebase Storage | версионирование бакета или `gcloud storage rsync` |
| Учётные записи (email, хеши паролей) | Firebase Auth | `firebase auth:export` |

## 1. Автоматический ежедневный экспорт Firestore

Подставьте свой `PROJECT_ID`. Бакет для копий должен находиться в том же регионе/мультирегионе, что и база.

```bash
PROJECT_ID=ваш-project-id
BUCKET=gs://$PROJECT_ID-backups

# 1) бакет для копий с автоудалением через 30 дней
gcloud storage buckets create $BUCKET --location=eu --uniform-bucket-level-access
gcloud storage buckets update $BUCKET --lifecycle-file=firebase/backup/lifecycle.json

# 2) сервисный аккаунт, который будет делать экспорт
gcloud iam service-accounts create firestore-backup --display-name="Firestore backup"
SA=firestore-backup@$PROJECT_ID.iam.gserviceaccount.com
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$SA" --role=roles/datastore.importExportAdmin
gcloud storage buckets add-iam-policy-binding $BUCKET --member="serviceAccount:$SA" --role=roles/storage.admin

# 3) расписание: каждый день в 03:00
gcloud services enable cloudscheduler.googleapis.com firestore.googleapis.com
gcloud scheduler jobs create http firestore-daily-export \
  --location=europe-west1 \
  --schedule="0 3 * * *" --time-zone="Europe/Moscow" \
  --uri="https://firestore.googleapis.com/v1/projects/$PROJECT_ID/databases/(default):exportDocuments" \
  --http-method=POST \
  --headers="Content-Type=application/json" \
  --message-body="{\"outputUriPrefix\":\"$BUCKET/firestore\"}" \
  --oauth-service-account-email=$SA
```

Разовый экспорт вручную (для проверки): `gcloud firestore export $BUCKET/firestore/manual-$(date +%F)`.
Каждый экспорт — это папка с датой внутри `$BUCKET/firestore/`. Срок хранения (30 дней) задаёт
`firebase/backup/lifecycle.json`.

Альтернатива — встроенные управляемые резервные копии Firestore
(`gcloud firestore backups schedules create --database='(default)' --recurrence=daily --retention=7d`);
это проще, но хранится внутри сервиса, а ТЗ описывает экспорт в Cloud Storage.

## 2. Файлы Storage и пользователи

```bash
# Версионирование: удалённые/перезаписанные аудио можно вернуть
gcloud storage buckets update gs://$PROJECT_ID.firebasestorage.app --versioning
# Копия аудио и обложек в бакет резервных копий
gcloud storage rsync -r gs://$PROJECT_ID.firebasestorage.app $BUCKET/storage
# Учётные записи (раз в неделю вручную или по расписанию)
firebase auth:export users.json --project $PROJECT_ID
```
Файл `users.json` содержит хеши паролей — храните его так же бережно, как ключи, и не добавляйте в Git.
(Имя основного бакета смотрите в консоли Firebase → Storage.)

## 3. Восстановление

1. Выберите папку копии: `gcloud storage ls $BUCKET/firestore/`.
2. **Сначала восстановите в проверочную базу** (создайте вторую базу в консоли Firestore, например `restore-test`):
   ```bash
   gcloud firestore import $BUCKET/firestore/ДАТА_ПАПКА --database=restore-test
   ```
   Проверьте данные в консоли.
3. Восстановление в рабочую базу:
   ```bash
   gcloud firestore import $BUCKET/firestore/ДАТА_ПАПКА
   ```
   Импорт **перезаписывает документы с совпадающими id, но не удаляет** документы, появившиеся позже копии.
   Если нужно вернуть базу ровно к состоянию копии, сначала удалите лишнее (или импортируйте в новую базу
   и переключите приложение).
4. Файлы: `gcloud storage rsync -r $BUCKET/storage gs://$PROJECT_ID.firebasestorage.app`.
5. Пользователи: `firebase auth:import users.json --hash-algo=SCRYPT ...` (параметры хеша смотрите в
   выгрузке/документации Firebase).
6. После восстановления выполните `POST /api/cluster/run` (админ-панель → Мониторинг), чтобы пересчитать
   `playsCount`, профили и кластеры.

## 4. Регламент

- Раз в месяц проверяйте, что экспорты создаются (папки с датами в бакете) и что тестовое восстановление проходит.
- Не реже раза в квартал отрабатывайте восстановление в проверочную базу.
- Доступ к бакету копий ограничьте администраторами проекта.
