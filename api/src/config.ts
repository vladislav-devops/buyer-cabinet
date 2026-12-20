import { z } from 'zod';

// Конфигурация только из переменных окружения (12-factor). Ошибка в конфиге
// роняет процесс при старте, а не на первом запросе.
const Env = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
  INVOICES_DIR: z.string().default('/app/invoices'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const MigrateEnv = z.object({
  MIGRATE_DATABASE_URL: z.url(),
  APP_DB_PASSWORD: z.string().min(12, 'APP_DB_PASSWORD: минимум 12 символов'),
  SEED_FILE: z.string().default('/app/seed/order.json'),
});

export type Config = z.infer<typeof Env>;
export type MigrateConfig = z.infer<typeof MigrateEnv>;

export const loadConfig = (): Config => Env.parse(process.env);
export const loadMigrateConfig = (): MigrateConfig => MigrateEnv.parse(process.env);
