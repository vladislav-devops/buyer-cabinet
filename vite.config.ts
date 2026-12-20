import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : сборка открывается из любой подпапки (GitHub Pages отдаёт сайт из /<repo>/)
export default defineConfig({
  base: './',
  plugins: [react()],
});
