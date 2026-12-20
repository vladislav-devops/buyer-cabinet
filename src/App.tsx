import { useEffect, useState } from 'react';
import { order } from './domain/order';
import { findScenario, type ScenarioId } from './domain/scenarios';
import { DemoBar } from './components/DemoBar';
import { StatusPanel } from './components/StatusPanel';
import { ActionCard } from './components/ActionCard';
import { SummaryCard } from './components/SummaryCard';
import { ItemsList } from './components/ItemsList';
import { PayerCard } from './components/PayerCard';

function readScenarioFromUrl(): ScenarioId {
  return findScenario(new URLSearchParams(window.location.search).get('state')).id;
}

export function App() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>(readScenarioFromUrl);
  const scenario = findScenario(scenarioId);

  // Состояние пишем в адрес (?state=...), чтобы можно было дать ссылку на конкретный экран.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('state', scenarioId);
    window.history.replaceState(null, '', url);
  }, [scenarioId]);

  return (
    <>
      <DemoBar current={scenarioId} onChange={setScenarioId} />

      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">УП</span>
            <span>
              <span className="brand__name">Учебный поставщик</span>
              <span className="brand__sub">Кабинет покупателя</span>
            </span>
          </div>
          <div className="topbar__user">{order.payer.name}</div>
        </div>
      </header>

      <main className="page">
        <div className="order-head">
          <p className="eyebrow">Ваша заявка</p>
          <h1>Заявка № {order.number}</h1>
          <p className="order-head__meta">
            {order.totalCount} позиций · канализационные трубы и фитинги
            <span className="training-chip">Учебные данные</span>
          </p>
        </div>

        <StatusPanel scenario={scenario} />

        <div className="layout">
          {scenario.action && (
            <div className="layout__action">
              {/* key сбрасывает выбранный ответ при смене сценария */}
              <ActionCard key={scenario.id} action={scenario.action} />
            </div>
          )}
          <div className="layout__summary">
            <SummaryCard scenario={scenario} />
          </div>
          <div className="layout__items">
            <ItemsList scenario={scenario} />
          </div>
          <div className="layout__payer">
            <PayerCard />
          </div>
        </div>

        <footer className="page-footer">
          Прототип. Реквизиты, суммы и счёт учебные, счёт не предназначен для оплаты.
        </footer>
      </main>
    </>
  );
}
