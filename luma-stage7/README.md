# LUMA — интеллектуальная музыкальная платформа

Статус: Этап 7 из 8 (админ-панель).

- Этап 1: архитектура, модель данных, Security Rules — docs/ARCHITECTURE.md
- Этап 2: интерфейс и плеер — docs/STAGE2.md
- Этап 3: авторизация, каталог, поиск — docs/STAGE3.md (там же инструкция запуска)
- Этап 4: плейлисты, избранное, история — docs/STAGE4.md
- Этап 5: события прослушивания и аналитика (FastAPI) — docs/STAGE5.md
- Этап 6: статистика и рекомендации — docs/STAGE6.md
- Этап 7: админ-панель — docs/STAGE7.md

Быстрый старт (локально, без облака): см. раздел «Запуск с эмуляторами» в docs/STAGE3.md.

    cd frontend && cp .env.example .env.local && npm install
    npm test        # палитра SASS/TS, поисковые ключи
    npm run dev     # http://localhost:3000
