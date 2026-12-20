const rub = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 13178600 -> "131 786 ₽"; копейки показываем, только если они есть. */
export function formatKopecks(kopecks: number): string {
  return rub.format(kopecks / 100);
}

const plural = new Intl.PluralRules('ru-RU');

/** pluralize(3, ['позиция','позиции','позиций']) -> "позиции" */
export function pluralize(n: number, forms: [string, string, string]): string {
  const rule = plural.select(n);
  if (rule === 'one') return forms[0];
  if (rule === 'few') return forms[1];
  return forms[2];
}
