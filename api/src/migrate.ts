// Одноразовый шаг перед запуском API (сервис migrate в compose):
// 1) применяет SQL-миграции по порядку, каждую в своей транзакции;
// 2) задаёт пароль роли приложения;
// 3) загружает учебную заявку, если её ещё нет, и сверяет итог с файлом.
// Работает под владельцем схемы. Сам API под этим пользователем не ходит.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import { loadMigrateConfig } from './config.ts';
import { SeedOrder } from './seed-schema.ts';

const MIGRATIONS_DIR = path.join(import.meta.dirname, '..', 'migrations');
const LOCK_ID = 853_933; // advisory lock: две копии migrate не пойдут параллельно

const log = (msg: string) => console.log(JSON.stringify({ level: 'info', component: 'migrate', msg }));

async function applyMigrations(db: pg.Client): Promise<void> {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);

  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.version));
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    await db.query('BEGIN');
    try {
      await db.query(sql);
      await db.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
      await db.query('COMMIT');
      log(`применена миграция ${file}`);
    } catch (err) {
      await db.query('ROLLBACK');
      throw new Error(`миграция ${file} не применилась: ${(err as Error).message}`);
    }
  }
}

async function setAppPassword(db: pg.Client, password: string): Promise<void> {
  // DDL не принимает параметры, поэтому строку собирает сам Postgres через format(%L):
  // экранирование делает база, а не конкатенация в коде.
  const { rows } = await db.query<{ sql: string }>(
    `SELECT format('ALTER ROLE cabinet_app PASSWORD %L', $1::text) AS sql`,
    [password],
  );
  await db.query(rows[0].sql);
}

async function seed(db: pg.Client, file: string): Promise<void> {
  const order = SeedOrder.parse(JSON.parse(await readFile(file, 'utf8')));

  const exists = await db.query('SELECT 1 FROM orders WHERE number = $1', [order.number]);
  if (exists.rowCount) {
    log(`заявка ${order.number} уже загружена, пропускаю`);
    return;
  }

  await db.query('BEGIN');
  try {
    const p = order.payer;
    const payer = await db.query<{ id: string }>(
      `INSERT INTO payers (name, inn, kpp, address, email, is_fictional, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [p.name, p.inn, p.kpp, p.address, p.email, p.isFictional, p.note],
    );

    // В учебных данных счёт уже выставлен, значит этап обработки "invoiced".
    const created = await db.query<{ id: string }>(
      `INSERT INTO orders (number, payer_id, currency, stage, payment_status, processing_note)
       VALUES ($1, $2, $3, 'invoiced', $4, $5) RETURNING id`,
      [order.number, payer.rows[0].id, order.currency, order.paymentStatus, order.processingNote ?? null],
    );
    const orderId = created.rows[0].id;

    for (const it of order.items) {
      await db.query(
        `INSERT INTO order_items (order_id, position, client_name, supplier_name, supplier_sku,
                                  quantity, unit, unit_price_kopecks, shipping_eta, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [orderId, it.id, it.clientName, it.supplierName, it.supplierSku, it.quantity, it.unit,
          it.unitPriceKopecks, it.shippingEta, it.status],
      );
    }

    await db.query(
      `INSERT INTO invoices (order_id, number, filename, storage_key, is_training, note)
       VALUES ($1, $2, $3, $3, $4, $5)`,
      [orderId, order.invoice.number, order.invoice.filename, order.invoice.isTraining, order.invoice.note],
    );

    // Сверка: суммы строк посчитала база (generated column). Они обязаны совпасть с файлом.
    const check = await db.query<{ total: string }>(
      `SELECT coalesce(sum(line_total_kopecks) FILTER (WHERE status = 'matched'), 0) AS total
         FROM order_items WHERE order_id = $1`,
      [orderId],
    );
    const total = Number(check.rows[0].total);
    if (total !== order.totalKopecks) {
      throw new Error(`итог в базе ${total} не совпадает с файлом ${order.totalKopecks}`);
    }
    for (const it of order.items) {
      const r = await db.query<{ line_total_kopecks: string | null }>(
        'SELECT line_total_kopecks FROM order_items WHERE order_id = $1 AND position = $2',
        [orderId, it.id],
      );
      const dbLine = r.rows[0].line_total_kopecks === null ? null : Number(r.rows[0].line_total_kopecks);
      if (dbLine !== it.lineTotalKopecks) {
        throw new Error(`позиция ${it.id}: сумма в базе ${dbLine}, в файле ${it.lineTotalKopecks}`);
      }
    }

    await db.query('COMMIT');
    log(`заявка ${order.number} загружена: ${order.items.length} позиций, итог ${total} коп.`);
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}

async function main(): Promise<void> {
  const cfg = loadMigrateConfig();
  const db = new pg.Client({ connectionString: cfg.MIGRATE_DATABASE_URL });
  await db.connect();
  try {
    await db.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    await applyMigrations(db);
    await setAppPassword(db, cfg.APP_DB_PASSWORD);
    await seed(db, cfg.SEED_FILE);
  } finally {
    await db.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => {});
    await db.end();
  }
}

main().catch((err: unknown) => {
  console.error(JSON.stringify({ level: 'error', component: 'migrate', msg: (err as Error).message }));
  process.exit(1);
});
