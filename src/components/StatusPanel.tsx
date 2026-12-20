import { PAYMENT, STAGES, stageIndex, type Scenario } from '../domain/scenarios';

export function StatusPanel({ scenario }: { scenario: Scenario }) {
  const current = stageIndex(scenario.stage);
  const payment = PAYMENT[scenario.payment];
  const needsAction = Boolean(scenario.action);

  return (
    <section className="card status" aria-labelledby="status-title">
      <div className="status__top">
        <div>
          <p className="eyebrow">Сейчас</p>
          <h2 id="status-title" className="status__headline">{scenario.headline}</h2>
          <p className="status__text">{scenario.text}</p>
        </div>
        <span className={`pill ${needsAction ? 'pill--warning' : 'pill--neutral'}`}>
          {needsAction ? 'Нужно ваше действие' : 'От вас ничего не требуется'}
        </span>
      </div>

      <ol className="stepper" aria-label="Этапы обработки заявки">
        {STAGES.map((stage, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'todo';
          const label = state === 'done' ? 'пройден' : state === 'current' ? 'текущий этап' : 'впереди';
          return (
            <li key={stage.id} className={`step step--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="step__dot" aria-hidden="true">
                {state === 'done' ? '✓' : i + 1}
              </span>
              <span className="step__body">
                <span className="step__title">{stage.title}</span>
                <span className="step__hint">
                  <span className="visually-hidden">{label}: </span>
                  {state === 'done' ? 'Готово' : stage.hint}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="status__bottom">
        <div className="status__payment">
          <span className="status__label">Оплата</span>
          <span className={`pill pill--${payment.tone}`}>{payment.title}</span>
          <span className="status__muted">{payment.text}</span>
        </div>
        <div className="status__next">
          <span className="status__label">Что дальше</span>
          <span>{scenario.next}</span>
        </div>
      </div>
    </section>
  );
}
