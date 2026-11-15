# LUMA — интеллектуальная музыкальная платформа

Статус: Этап 2 из 8 (тема, layout, глобальный плеер).

- Этап 1: архитектура, модель данных, Security Rules — docs/ARCHITECTURE.md
- Этап 2: интерфейс и плеер — docs/STAGE2.md

Запуск:

    cd frontend
    cp .env.example .env.local     # NEXT_PUBLIC_USE_DEMO_DATA=true уже включено
    npm install
    npm run dev                    # http://localhost:3000
    npm test                       # проверка совпадения палитры SASS и TypeScript

Firebase для Этапа 2 не нужен: медиатека демонстрационная.
