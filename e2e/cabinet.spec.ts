import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Сценарии покупателя в настоящем браузере, на компьютере и на телефоне.
// Страница работает с живым API и PostgreSQL.

const nbsp = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

test.describe('страница заявки', () => {
  test('по умолчанию: счёт выставлен, 9 из 10, итог 131 786 ₽, данные из API', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByTestId('data-source')).toHaveText('Данные: API и PostgreSQL');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Заявка № 853933');
    await expect(page.locator('#status-title')).toHaveText('Счёт выставлен, ждём оплату');
    await expect(page.locator('.status__payment .pill')).toHaveText('Ожидает оплаты');

    expect(nbsp(await page.locator('.summary__total').innerText())).toBe('131 786 ₽');
    expect(nbsp(await page.locator('.items__footer-total').innerText())).toBe('131 786 ₽');
    await expect(page.locator('.row:not(.row--header)')).toHaveCount(10);

    // неподобранная позиция не выглядит бесплатной: нет цены, есть объяснение
    const pending = page.locator('.row--pending');
    await expect(pending).toHaveCount(1);
    await expect(pending).toContainText('Тройник DN160/110 45°');
    await expect(pending).toContainText('Ищем у поставщиков');
    await expect(pending).toContainText('не оценена');
    await expect(pending).not.toContainText('0 ₽');
  });

  test('шесть состояний переключаются и пишутся в адрес', async ({ page }) => {
    await page.goto('./');
    const cases: [string, string, string, boolean][] = [
      ['Заявка получена', 'received', 'Счёт ещё не выставлен', false],
      ['Идёт подбор', 'matching', 'Счёт ещё не выставлен', false],
      ['Нужен ответ покупателя', 'question', 'Счёт ещё не выставлен', false],
      ['Счёт выставлен', 'invoiced', 'Ожидает оплаты', true],
      ['Оплата на проверке', 'checking', 'Платёж проверяем', true],
      ['Оплачено, собираем', 'assembling', 'Оплачено', true],
    ];
    for (const [label, state, payment, hasInvoice] of cases) {
      await page.getByRole('radio', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`state=${state}`));
      await expect(page.locator('.status__payment .pill')).toHaveText(payment);
      await expect(page.locator('a[download]').first()).toHaveCount(hasInvoice ? 1 : 0);
    }
  });

  test('ссылка на состояние открывает именно его', async ({ page }) => {
    await page.goto('./?state=question');
    await expect(page.locator('#status-title')).toHaveText('Нужен ваш ответ по одной позиции');
    await expect(page.locator('.row--question')).toContainText('Нужен ваш ответ');
  });

  test('счёт скачивается: PDF из API, тот же файл, что учебный', async ({ page }) => {
    await page.goto('./?state=invoiced');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.action a[download]').click(),
    ]);
    expect(download.suggestedFilename()).toBe('schet-DEMO-853933.pdf');
    const file = readFileSync((await download.path())!);
    const original = readFileSync(new URL('../public/invoice-demo.pdf', import.meta.url));
    expect(file.equals(original)).toBe(true);
  });

  test('ответ покупателя сохраняется в PostgreSQL', async ({ page, request }) => {
    const before = (await (await request.get('./api/orders/853933')).json()).answers.length;

    await page.goto('./?state=question');
    await expect(page.getByTestId('data-source')).toHaveText('Данные: API и PostgreSQL');
    await page.getByRole('button', { name: 'Предложите замену' }).click();
    await expect(page.locator('.action__done')).toContainText('Ответ сохранён в базе');

    const after = (await (await request.get('./api/orders/853933')).json()).answers;
    expect(after.length).toBe(before + 1);
    expect(after[0]).toMatchObject({ itemId: 10, choice: 'Предложите замену' });
  });

  test('нет горизонтальной прокрутки, длинные названия переносятся', async ({ page }) => {
    await page.goto('./');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const longName = page.getByText('Муфта ПВХ соединительная для наружной канализации DN110');
    await expect(longName).toBeVisible();
  });

  test('скриншот страницы целиком', async ({ page }, info) => {
    await page.goto('./');
    await expect(page.getByTestId('data-source')).toHaveText('Данные: API и PostgreSQL');
    await page.screenshot({ path: `screenshots/${info.project.name}.png`, fullPage: true });
  });
});

test.describe('мобильная раскладка', () => {
  test.skip(({ isMobile }) => !isMobile, 'только для телефона');

  test('позиции карточками: у чисел подписи, шаги вертикально', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.row--header')).toBeHidden();
    const label = await page
      .locator('.row:not(.row--header) [data-label="Сумма"]')
      .first()
      .evaluate((el) => getComputedStyle(el, '::before').content);
    expect(label).toBe('"Сумма"');
    const stepper = await page.locator('.stepper').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(stepper).toBe(1);
  });
});

test('скриншот состояния с вопросом', async ({ page }, info) => {
  await page.goto('./?state=question');
  await expect(page.locator('#status-title')).toHaveText('Нужен ваш ответ по одной позиции');
  await page.screenshot({ path: `screenshots/${info.project.name}-question.png`, fullPage: false });
});
