import { SCENARIOS, type ScenarioId } from '../domain/scenarios';

interface Props {
  current: ScenarioId;
  onChange: (id: ScenarioId) => void;
}

/** Панель только для демонстрации прототипа: в настоящем кабинете статус приходит с сервера. */
export function DemoBar({ current, onChange }: Props) {
  return (
    <div className="demobar" role="region" aria-label="Переключатель состояний прототипа">
      <div className="demobar__inner">
        <span className="demobar__label">Демо: состояние заявки</span>
        <div className="demobar__options" role="radiogroup" aria-label="Состояние заявки">
          {SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={s.id === current}
              className={`demobar__btn${s.id === current ? ' is-active' : ''}`}
              onClick={() => onChange(s.id)}
            >
              <span className="demobar__num">{i + 1}</span>
              {s.demoLabel}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
