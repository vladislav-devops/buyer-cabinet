import { order } from '../domain/order';

export function PayerCard() {
  const p = order.payer;
  return (
    <section className="card payer" aria-labelledby="payer-title">
      <h2 id="payer-title" className="card__title">Плательщик</h2>
      <dl className="payer__list">
        <div>
          <dt>Организация</dt>
          <dd>{p.name}</dd>
        </div>
        <div>
          <dt>ИНН / КПП</dt>
          <dd className="mono">{p.inn} / {p.kpp}</dd>
        </div>
        <div>
          <dt>Адрес</dt>
          <dd>{p.address}</dd>
        </div>
        <div>
          <dt>Почта для документов</dt>
          <dd>{p.email}</dd>
        </div>
      </dl>
      {p.isFictional && <p className="payer__note">{p.note}</p>}
    </section>
  );
}
