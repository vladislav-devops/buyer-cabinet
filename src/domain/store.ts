import { computed, shallowRef } from 'vue';
import { order as snapshot } from './order';
import type { BuyerAnswer, Order } from './types';

// Откуда страница берёт данные:
// - на GitHub Pages только снимок, вшитый в сборку (сервера там нет);
// - в Docker-версии (VITE_DATA_SOURCE=api) после загрузки страница
//   запрашивает заявку у API, а API читает её из PostgreSQL.
// Готовый HTML всегда рендерится со снимка, поэтому страница видна и без JS.

export const apiEnabled = import.meta.env.VITE_DATA_SOURCE === 'api';

export type DataSource = 'snapshot' | 'api' | 'api-error';

export const orderState = shallowRef<Order>(snapshot);
export const dataSource = shallowRef<DataSource>('snapshot');

const apiBase = () => `./api/orders/${encodeURIComponent(orderState.value.number)}`;

export async function loadOrderFromApi(): Promise<void> {
  if (!apiEnabled) return;
  try {
    const res = await fetch(apiBase(), { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    orderState.value = (await res.json()) as Order;
    dataSource.value = 'api';
  } catch {
    // API недоступен: страница остаётся со снимком и честно об этом говорит
    dataSource.value = 'api-error';
  }
}

export type AnswerResult = { saved: true; answer: BuyerAnswer } | { saved: false; reason: 'demo' | 'error' };

export async function sendAnswer(itemId: number, choice: string): Promise<AnswerResult> {
  if (!apiEnabled || dataSource.value !== 'api') return { saved: false, reason: 'demo' };
  try {
    const res = await fetch(`${apiBase()}/items/${itemId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ choice }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { saved: true, answer: (await res.json()) as BuyerAnswer };
  } catch {
    return { saved: false, reason: 'error' };
  }
}

/** Ссылка на PDF: из API в Docker-версии, статический файл на Pages. */
export const invoiceLink = computed(() => {
  const inv = orderState.value.invoice;
  if (!inv) return null;
  return {
    href: dataSource.value === 'api' ? `${apiBase()}/invoice` : `./${inv.filename}`,
    downloadName: `schet-${inv.number}.pdf`,
  };
});
