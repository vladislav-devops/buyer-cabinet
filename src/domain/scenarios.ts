// Статусы заявки глазами покупателя.
// Две независимые оси: этап обработки заявки (что делает поставщик)
// и статус оплаты (что происходит с деньгами). Они меняются в разное время,
// поэтому в интерфейсе показаны отдельно.

export type StageId = 'received' | 'matching' | 'invoiced' | 'assembling' | 'shipped';
export type PaymentId = 'none' | 'awaiting' | 'checking' | 'paid';
export type ItemsView = 'queued' | 'data';
export type ScenarioId = 'received' | 'matching' | 'question' | 'invoiced' | 'checking' | 'assembling';

export interface Stage {
  id: StageId;
  title: string;
  hint: string;
}

export const STAGES: Stage[] = [
  { id: 'received', title: 'Заявка получена', hint: 'Проверяем список' },
  { id: 'matching', title: 'Подбор товаров', hint: 'Ищем у поставщиков' },
  { id: 'invoiced', title: 'Счёт выставлен', hint: 'Ждём оплату' },
  { id: 'assembling', title: 'Комплектация', hint: 'Собираем на складе' },
  { id: 'shipped', title: 'Отгрузка', hint: 'Передаём в доставку' },
];

export type Tone = 'neutral' | 'warning' | 'info' | 'success';

export const PAYMENT: Record<PaymentId, { title: string; text: string; tone: Tone }> = {
  none: { title: 'Счёт ещё не выставлен', text: 'Платить пока ничего не нужно.', tone: 'neutral' },
  awaiting: { title: 'Ожидает оплаты', text: 'Отгрузка начнётся после оплаты.', tone: 'warning' },
  checking: { title: 'Платёж проверяем', text: 'Деньги поступили, сверяем с банком.', tone: 'info' },
  paid: { title: 'Оплачено', text: 'Оплата подтверждена.', tone: 'success' },
};

export interface Action {
  kind: 'pay' | 'answer';
  title: string;
  text: string;
  /** Для kind='answer': id позиции, по которой нужен ответ, и варианты. */
  itemId?: number;
  options?: string[];
}

export interface Scenario {
  id: ScenarioId;
  demoLabel: string;
  stage: StageId;
  payment: PaymentId;
  items: ItemsView;
  invoiceReady: boolean;
  headline: string;
  text: string;
  next: string;
  action?: Action;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'received',
    demoLabel: 'Заявка получена',
    stage: 'received',
    payment: 'none',
    items: 'queued',
    invoiceReady: false,
    headline: 'Заявка получена',
    text: 'Мы получили ваш список из 10 позиций. Менеджер проверит его и начнёт искать товары у поставщиков.',
    next: 'Покажем здесь подобранные товары и цены, как только они появятся.',
  },
  {
    id: 'matching',
    demoLabel: 'Идёт подбор',
    stage: 'matching',
    payment: 'none',
    items: 'data',
    invoiceReady: false,
    headline: 'Подбираем товары',
    text: 'Цены на подобранные позиции уже видны в списке. Одну позицию ещё ищем у поставщиков.',
    next: 'Менеджер проверит предложение и выставит счёт на подобранные позиции.',
  },
  {
    id: 'question',
    demoLabel: 'Нужен ответ покупателя',
    stage: 'matching',
    payment: 'none',
    items: 'data',
    invoiceReady: false,
    headline: 'Нужен ваш ответ по одной позиции',
    text: 'Подбор почти закончен, но по одной позиции нам нужно ваше решение.',
    next: 'После ответа закончим подбор и выставим счёт.',
    action: {
      kind: 'answer',
      itemId: 10,
      title: 'Тройник DN160/110 45°, 4 шт.',
      text: 'Точного совпадения нет на складах поставщиков. Можем привезти именно его под заказ, это дольше, или подобрать замену с другим углом. Как вам удобнее?',
      options: ['Ждать точное совпадение', 'Предложите замену', 'Убрать из заявки'],
    },
  },
  {
    id: 'invoiced',
    demoLabel: 'Счёт выставлен',
    stage: 'invoiced',
    payment: 'awaiting',
    items: 'data',
    invoiceReady: true,
    headline: 'Счёт выставлен, ждём оплату',
    text: 'В счёт вошли 9 подобранных позиций. Тройник DN160/110 45° ещё ищем, он в счёт не включён.',
    next: 'После оплаты начнём собирать заказ. По тройнику пришлём отдельное предложение.',
    action: {
      kind: 'pay',
      title: 'Оплатите счёт',
      text: 'Скачайте счёт и оплатите его по реквизитам из документа. Отгрузка начнётся после поступления оплаты.',
    },
  },
  {
    id: 'checking',
    demoLabel: 'Оплата на проверке',
    stage: 'invoiced',
    payment: 'checking',
    items: 'data',
    invoiceReady: true,
    headline: 'Платёж получен, проверяем',
    text: 'Обычно сверка занимает до одного рабочего дня. От вас ничего не требуется.',
    next: 'Как только оплата подтвердится, начнём собирать заказ.',
  },
  {
    id: 'assembling',
    demoLabel: 'Оплачено, собираем',
    stage: 'assembling',
    payment: 'paid',
    items: 'data',
    invoiceReady: true,
    headline: 'Оплата получена, собираем заказ',
    text: 'Срок отгрузки по каждой позиции указан в списке: от 2–3 до 5–7 рабочих дней после оплаты.',
    next: 'Сообщим, когда заказ передадут в доставку.',
  },
];

/** Состояние по умолчанию соответствует учебным данным: 9 из 10 подобраны, счёт есть, не оплачено. */
export const DEFAULT_SCENARIO: ScenarioId = 'invoiced';

export function findScenario(id: string | null): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS.find((s) => s.id === DEFAULT_SCENARIO)!;
}

export function stageIndex(id: StageId): number {
  return STAGES.findIndex((s) => s.id === id);
}
