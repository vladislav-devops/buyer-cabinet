import { describe, expect, it } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import App from './App.vue';

// Страница собирается в готовый HTML. Проверяем, что в нём есть всё главное
// без JavaScript: так её увидит поисковик, превью ссылки или проверяющий агент.
describe('готовый HTML страницы', () => {
  it('содержит номер заявки, статус, итог, все позиции и ссылку на счёт', async () => {
    const html = (await renderToString(createSSRApp(App))).replace(/\u202f|\u00a0/g, ' ');

    expect(html).toContain('Заявка № 853933');
    expect(html).toContain('Счёт выставлен, ждём оплату');
    expect(html).toContain('131 786 ₽');
    expect(html).toContain('Ищем у поставщиков');
    expect(html).toContain('ООО Учебный покупатель');
    expect(html).toMatch(/href="\.\/invoice-demo\.pdf"[^>]*download=/);
    expect(html.match(/class="row__num"/g)).toHaveLength(10);
  });
});
