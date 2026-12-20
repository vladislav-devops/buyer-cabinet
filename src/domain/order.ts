import raw from '../data/order.json';
import type { Order, OrderItem } from './types';

export const order = raw as Order;

export const invoiceHref = `./${order.invoice.filename}`;
export const invoiceDownloadName = `schet-${order.invoice.number}.pdf`;

export function isPriced(item: OrderItem): boolean {
  return item.status === 'matched' && item.lineTotalKopecks !== null;
}

/** Итог считаем сами по строкам, а не берём готовое поле: так видно расхождение с учётной системой. */
export function pricedTotalKopecks(items: OrderItem[]): number {
  return items.reduce((sum, item) => (isPriced(item) ? sum + (item.lineTotalKopecks ?? 0) : sum), 0);
}

export function pricedCount(items: OrderItem[]): number {
  return items.filter(isPriced).length;
}

/** "2-3 рабочих дня после оплаты" -> "2–3 рабочих дня после оплаты" (типографский диапазон). */
export function formatEta(eta: string): string {
  return eta.replace(/(\d)-(\d)/g, '$1–$2');
}
