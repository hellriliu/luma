# LUMA — интеллектуальная музыкальная платформа

Статус: Этап 1 (архитектура, модель данных, Security Rules, зависимости).
Подробности: docs/ARCHITECTURE.md. Полный README (запуск, деплой, бэкапы)
будет на Этапе 8.

Быстрая проверка:

    cd frontend && cp .env.example .env.local && npm install && npm run typecheck
    cd ../firebase && firebase emulators:start
