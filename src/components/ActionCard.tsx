import { useState } from 'react';
import type { Action } from '../domain/scenarios';
import { InvoiceButton } from './InvoiceButton';

export function ActionCard({ action }: { action: Action }) {
  const [answer, setAnswer] = useState<string | null>(null);

  return (
    <section className="card action" aria-labelledby="action-title">
      <p className="eyebrow eyebrow--warning">Нужно ваше действие</p>
      <h2 id="action-title" className="action__title">{action.title}</h2>
      <p className="action__text">{action.text}</p>

      {action.kind === 'pay' && (
        <div className="action__buttons">
          <InvoiceButton />
          <span className="action__hint">Счёт учебный, оплачивать его не нужно.</span>
        </div>
      )}

      {action.kind === 'answer' && !answer && (
        <div className="action__buttons">
          {action.options?.map((opt) => (
            <button key={opt} type="button" className="btn btn--secondary" onClick={() => setAnswer(opt)}>
              {opt}
            </button>
          ))}
        </div>
      )}

      {action.kind === 'answer' && answer && (
        <div className="action__done" role="status">
          <strong>Ответ записан: «{answer}».</strong> Менеджер получит его и продолжит подбор.
          <span className="action__hint"> В прототипе ответ никуда не отправляется.</span>
          <button type="button" className="link-btn" onClick={() => setAnswer(null)}>
            Изменить ответ
          </button>
        </div>
      )}
    </section>
  );
}
