import pg from 'pg';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';

const cfg = loadConfig();

const db = new pg.Pool({
  connectionString: cfg.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 5_000, // зависший запрос не держит соединение вечно
  application_name: 'buyer-cabinet-api',
});

const app = await buildApp({ db, invoicesDir: cfg.INVOICES_DIR, logLevel: cfg.LOG_LEVEL });

// Мягкая остановка: docker stop шлёт SIGTERM, дожидаемся текущих запросов и закрываем пул.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, async () => {
    app.log.info({ signal }, 'shutting down');
    await app.close();
    await db.end();
    process.exit(0);
  });
}

await app.listen({ port: cfg.PORT, host: cfg.HOST });
