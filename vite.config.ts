import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// base './' : сборка открывается из любой подпапки (GitHub Pages отдаёт сайт из /<repo>/)
export default defineConfig({
  base: './',
  plugins: [vue()],
  ssgOptions: {
    // одна страница, без роутера: vite-ssg рендерит её в готовый HTML на этапе сборки
    formatting: 'none',
  },
});
