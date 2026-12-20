/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// base './' : сборка открывается из любой подпапки (GitHub Pages отдаёт сайт из /<repo>/)
export default defineConfig({
  base: './',
  plugins: [vue()],
  // в dev-режиме /api проксируется на локально запущенный API
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  // тесты фронта; у API свои интеграционные тесты в api/test
  test: { include: ['src/**/*.test.ts'] },
  ssgOptions: {
    // одна страница, без роутера: vite-ssg рендерит её в готовый HTML на этапе сборки
    formatting: 'none',
  },
});
