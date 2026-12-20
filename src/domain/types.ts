// Форма данных повторяет учебный order.json. Все деньги в копейках (целые числа),
// чтобы не ловить ошибки округления float при суммировании.

export type ItemStatus = 'matched' | 'pending';

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface Invoice {
  number: string;
  filename: string;
  url: string;
  isTraining: boolean;
  note: string;
}

export interface Order {
  number: string;
  paymentStatus: string;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: Payer;
  invoice: Invoice;
  items: OrderItem[];
  processingNote: string;
}
