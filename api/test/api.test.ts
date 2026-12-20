// Интеграционные тесты на поднятом compose: запрос идёт через nginx в API, API в PostgreSQL.
// Запуск: docker compose up --build --wait && npm --prefix api run test:integration
// Адрес можно переопределить: BASE_URL=http://host:port

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';

const BASE = process.env.BASE_URL ?? 'http://localhost:8080';
const ORDER = '853933';
const ROOT = path.join(import.meta.dirname, '..', '..');

async function json(res: Response): Promise<any> {
  assert.match(res.headers.get('content-type') ?? '', /application\/json/);
  return res.json();
}

describe('API через nginx', () => {
  it('health: API жив и видит базу', async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await json(res), { status: 'ok' });
  });

  it('заявка из PostgreSQL совпадает с учебными данными', async () => {
    const res = await fetch(`${BASE}/api/orders/${ORDER}`);
    assert.equal(res.status, 200);
    const order = await json(res);
    const seed = JSON.parse(await readFile(path.join(ROOT, 'src/data/order.json'), 'utf8'));

    assert.equal(order.number, ORDER);
    assert.equal(order.stage, 'invoiced');
    assert.equal(order.paymentStatus, 'unpaid');
    assert.equal(order.totalKopecks, 13_178_600); // 131 786 ₽ посчитала база
    assert.equal(order.processedCount, 9);
    assert.equal(order.totalCount, 10);
    assert.equal(order.invoice.number, 'DEMO-853933');

    // каждая позиция: те же поля и суммы, что в файле (суммы строк считает generated column)
    assert.equal(order.items.length, seed.items.length);
    for (const [i, item] of order.items.entries()) {
      assert.deepEqual(item, seed.items[i], `позиция ${item.id}`);
    }
  });

  it('счёт отдаётся PDF-файлом тот же, что учебный', async () => {
    const res = await fetch(`${BASE}/api/orders/${ORDER}/invoice`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.match(res.headers.get('content-disposition') ?? '', /attachment; filename="schet-DEMO-853933\.pdf"/);
    const got = Buffer.from(await res.arrayBuffer());
    const want = await readFile(path.join(ROOT, 'public/invoice-demo.pdf'));
    const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
    assert.equal(sha(got), sha(want));
  });

  it('ответ покупателя по неподобранной позиции сохраняется в базе', async () => {
    const choice = `Предложите замену (тест ${Date.now()})`;
    const res = await fetch(`${BASE}/api/orders/${ORDER}/items/10/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choice }),
    });
    assert.equal(res.status, 201);
    const saved = await json(res);
    assert.equal(saved.itemId, 10);
    assert.equal(saved.choice, choice);

    const order = await json(await fetch(`${BASE}/api/orders/${ORDER}`));
    assert.ok(order.answers.some((a: { choice: string }) => a.choice === choice), 'ответ виден в заявке');
  });

  it('по уже подобранной позиции ответ не принимается', async () => {
    const res = await fetch(`${BASE}/api/orders/${ORDER}/items/1/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choice: 'тест' }),
    });
    assert.equal(res.status, 409);
  });

  it('плохой ввод отклоняется до базы', async () => {
    const cases: [string, RequestInit | undefined, number][] = [
      [`/api/orders/abc`, undefined, 400], // номер не цифрами
      [`/api/orders/1'%20OR%201=1`, undefined, 400], // попытка SQL-инъекции не доходит до запроса
      [`/api/orders/999999`, undefined, 404],
      [`/api/orders/${ORDER}/items/10/answers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"choice":""}' }, 400],
      [`/api/orders/${ORDER}/items/10/answers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ choice: 'x'.repeat(201) }) }, 400],
    ];
    for (const [url, init, status] of cases) {
      const res = await fetch(`${BASE}${url}`, init);
      assert.equal(res.status, status, url);
      const body = await res.text();
      assert.doesNotMatch(body, /stack|SELECT|postgres/i, 'наружу не утекают детали');
    }
  });
});

describe('nginx', () => {
  it('отдаёт готовый HTML с данными и заголовки безопасности', async () => {
    const res = await fetch(`${BASE}/`);
    assert.equal(res.status, 200);
    const html = (await res.text()).replaceAll('&nbsp;', ' ');
    assert.ok(html.includes('Заявка № 853933'));
    assert.ok(html.includes('131 786 ₽'));

    const h = res.headers;
    assert.match(h.get('content-security-policy') ?? '', /default-src 'self'/);
    assert.match(h.get('content-security-policy') ?? '', /frame-ancestors 'none'/);
    assert.equal(h.get('x-content-type-options'), 'nosniff');
    assert.ok(h.get('referrer-policy'));
    assert.doesNotMatch(h.get('server') ?? '', /\d/, 'версия nginx скрыта');
  });

  it('заголовки безопасности есть и на ответах API', async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('content-security-policy') ?? '', /default-src 'self'/);
  });
});
