import { describe, expect, it } from 'vitest';
import { formatKopecks } from './money';
import { order, pricedCount, pricedTotalKopecks } from './order';
import { SCENARIOS, findScenario } from './scenarios';

describe('учебная заявка', () => {
  it('сумма каждой строки равна цене, умноженной на количество', () => {
    for (const item of order.items.filter((i) => i.status === 'matched')) {
      expect(item.lineTotalKopecks).toBe(item.unitPriceKopecks! * item.quantity);
    }
  });

  it('итог по оценённым позициям 131 786 ₽ и совпадает с полем totalKopecks', () => {
    expect(pricedTotalKopecks(order.items)).toBe(13_178_600);
    expect(pricedTotalKopecks(order.items)).toBe(order.totalKopecks);
    expect(formatKopecks(order.totalKopecks).replace(/\s/g, ' ')).toBe('131 786 ₽');
  });

  it('9 из 10 позиций подобраны, неподобранная без цены', () => {
    expect(pricedCount(order.items)).toBe(9);
    expect(order.items).toHaveLength(10);
    const pending = order.items.filter((i) => i.status === 'pending');
    expect(pending.map((i) => i.id)).toEqual([10]);
    expect(pending[0].lineTotalKopecks).toBeNull();
  });
});

describe('сценарии', () => {
  it('по умолчанию открывается состояние из учебных данных: счёт выставлен, не оплачено', () => {
    const s = findScenario(null);
    expect(s.stage).toBe('invoiced');
    expect(s.payment).toBe('awaiting');
    expect(s.invoiceReady).toBe(true);
  });

  it('неизвестный state в адресе не ломает страницу', () => {
    expect(findScenario('garbage').id).toBe('invoiced');
  });

  it('счёт есть во всех состояниях, где идёт оплата', () => {
    for (const s of SCENARIOS) {
      if (s.payment !== 'none') expect(s.invoiceReady).toBe(true);
    }
  });
});
