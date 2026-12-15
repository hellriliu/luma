import { defineConfig } from 'vitest/config';

// Тесты чистой логики (без браузера): палитра, поиск, период, трекер прослушиваний, админ-хелперы
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
