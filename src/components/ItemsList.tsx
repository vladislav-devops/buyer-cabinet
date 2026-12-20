import { formatKopecks, pluralize } from '../domain/money';
import { formatEta, order, pricedCount, pricedTotalKopecks } from '../domain/order';
import type { Scenario } from '../domain/scenarios';
import type { OrderItem } from '../domain/types';

type RowState = 'matched' | 'searching' | 'question' | 'queued';

function rowState(item: OrderItem, scenario: Scenario): RowState {
  if (scenario.items === 'queued') return 'queued';
  if (item.status === 'matched') return 'matched';
  if (scenario.action?.kind === 'answer' && scenario.action.itemId === item.id) return 'question';
  return 'searching';
}

const PENDING_TEXT: Record<Exclude<RowState, 'matched'>, { badge: string; text: string }> = {
  queued: { badge: 'В очереди на подбор', text: 'Менеджер ещё не начал подбор по этой позиции.' },
  searching: { badge: 'Ищем у поставщиков', text: 'Цену и срок покажем после подбора. В сумму позиция пока не входит.' },
  question: { badge: 'Нужен ваш ответ', text: 'Ответьте на вопрос менеджера выше, чтобы мы закончили подбор.' },
};

export function ItemsList({ scenario }: { scenario: Scenario }) {
  const items = order.items;
  const queued = scenario.items === 'queued';
  const priced = queued ? 0 : pricedCount(items);
  const unpriced = items.length - priced;

  return (
    <section className="card items" aria-labelledby="items-title">
      <div className="items__head">
        <h2 id="items-title" className="card__title">Товары в заявке</h2>
        <span className="items__legend">
          <span className="legend legend--client">в вашей заявке</span>
          <span className="legend legend--supplier">что предлагаем</span>
        </span>
      </div>

      <div className="items__table" role="table" aria-label="Позиции заявки">
        <div className="row row--header" role="row">
          <span role="columnheader">№</span>
          <span role="columnheader">Позиция заявки и подобранный товар</span>
          <span role="columnheader" className="num">Кол-во</span>
          <span role="columnheader" className="num">Цена</span>
          <span role="columnheader" className="num">Сумма</span>
        </div>

        {items.map((item) => {
          const state = rowState(item, scenario);
          return state === 'matched' ? (
            <MatchedRow key={item.id} item={item} />
          ) : (
            <PendingRow key={item.id} item={item} state={state} />
          );
        })}
      </div>

      <div className="items__footer">
        {queued ? (
          <span>Цены появятся после подбора.</span>
        ) : (
          <>
            <span>
              Итого по {priced} {pluralize(priced, ['подобранной позиции', 'подобранным позициям', 'подобранным позициям'])}
              {unpriced > 0 && (
                <span className="items__footer-note">
                  {' '}без учёта {unpriced} {pluralize(unpriced, ['позиции', 'позиций', 'позиций'])} в подборе
                </span>
              )}
            </span>
            <strong className="items__footer-total">{formatKopecks(pricedTotalKopecks(items))}</strong>
          </>
        )}
      </div>
    </section>
  );
}

function MatchedRow({ item }: { item: OrderItem }) {
  return (
    <div className="row" role="row">
      <span className="row__num" role="cell">{item.id}</span>
      <div className="row__names" role="cell">
        <p className="name name--client">
          <span className="name__tag">В заявке</span>
          {item.clientName}
        </p>
        <p className="name name--supplier">
          <span className="name__tag">Предлагаем</span>
          {item.supplierName}
          {item.supplierSku && <span className="sku">арт. {item.supplierSku}</span>}
        </p>
      </div>
      <span className="row__cell num" role="cell" data-label="Кол-во">
        {item.quantity} {item.unit}
      </span>
      <span className="row__cell num" role="cell" data-label="Цена">
        {formatKopecks(item.unitPriceKopecks!)}
      </span>
      <span className="row__cell num row__sum" role="cell" data-label="Сумма">
        {formatKopecks(item.lineTotalKopecks!)}
      </span>
      <span className="row__cell row__eta" role="cell" data-label="Отгрузка">
        {item.shippingEta ? formatEta(item.shippingEta) : <span className="muted">Срок уточняется</span>}
      </span>
    </div>
  );
}

function PendingRow({ item, state }: { item: OrderItem; state: Exclude<RowState, 'matched'> }) {
  const copy = PENDING_TEXT[state];
  return (
    <div className={`row row--pending row--${state}`} role="row">
      <span className="row__num" role="cell">{item.id}</span>
      <div className="row__names" role="cell">
        <p className="name name--client">
          <span className="name__tag">В заявке</span>
          {item.clientName}
        </p>
        <p className="pending">
          <span className={`pill pill--${state === 'question' ? 'warning' : 'neutral'}`}>{copy.badge}</span>
          <span className="pending__text">{copy.text}</span>
        </p>
      </div>
      <span className="row__cell num" role="cell" data-label="Кол-во">
        {item.quantity} {item.unit}
      </span>
      <span className="row__cell row__nopr" role="cell" data-label="Цена и сумма">
        не оценена
      </span>
      <span className="row__cell row__eta" role="cell" data-label="Отгрузка">
        <span className="muted">после подбора</span>
      </span>
    </div>
  );
}
