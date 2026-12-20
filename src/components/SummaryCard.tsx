import { formatKopecks, pluralize } from '../domain/money';
import { order, pricedCount, pricedTotalKopecks } from '../domain/order';
import type { Scenario } from '../domain/scenarios';
import { InvoiceButton } from './InvoiceButton';

export function SummaryCard({ scenario }: { scenario: Scenario }) {
  const queued = scenario.items === 'queued';
  const items = order.items;
  const priced = queued ? 0 : pricedCount(items);
  const total = queued ? 0 : pricedTotalKopecks(items);
  const unpriced = queued ? items : items.filter((i) => i.status !== 'matched');
  const percent = Math.round((priced / items.length) * 100);

  return (
    <section className="card summary" aria-labelledby="summary-title">
      <h2 id="summary-title" className="summary__label">
        {queued ? 'Сумма заявки' : scenario.invoiceReady ? 'Сумма по счёту' : 'Предварительная сумма'}
      </h2>

      {queued ? (
        <p className="summary__empty">Появится после подбора товаров</p>
      ) : (
        <p className="summary__total">{formatKopecks(total)}</p>
      )}

      <div className="progress" aria-hidden="true">
        <span className="progress__bar" style={{ width: `${percent}%` }} />
      </div>
      <p className="summary__count">
        Оценено {priced} из {items.length} {pluralize(items.length, ['позиции', 'позиций', 'позиций'])}
      </p>

      {!queued && unpriced.length > 0 && (
        <div className="note note--info">
          <strong>{scenario.invoiceReady ? 'Сумма заявки ещё может вырасти.' : 'Итог может измениться.'}</strong>{' '}
          {unpriced.map((i) => `${i.clientName}, ${i.quantity} ${i.unit}`).join('; ')} ещё{' '}
          {unpriced.length === 1 ? 'не оценён и не входит' : 'не оценены и не входят'} в сумму.{' '}
          {scenario.invoiceReady
            ? 'Когда подберём, пришлём отдельное предложение. Уже выставленный счёт не изменится.'
            : 'Когда подберём, сумма заявки вырастет на его стоимость.'}
        </div>
      )}

      <div className="summary__invoice">
        {scenario.invoiceReady ? (
          <>
            <div className="file">
              <span className="file__icon" aria-hidden="true">PDF</span>
              <span>
                <span className="file__name">Счёт {order.invoice.number}</span>
                <span className="file__meta">
                  {priced} {pluralize(priced, ['позиция', 'позиции', 'позиций'])} на {formatKopecks(total)}
                </span>
              </span>
            </div>
            <InvoiceButton variant={scenario.action?.kind === 'pay' ? 'secondary' : 'primary'} />
          </>
        ) : (
          <p className="summary__muted">
            Счёт появится здесь, когда менеджер проверит подобранные товары.
          </p>
        )}
      </div>

      <p className="summary__fine">Учебная сумма, НДС отдельно не начисляется.</p>
    </section>
  );
}
