import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';
import Fastify, { type FastifyInstance } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import type pg from 'pg';
import { z } from 'zod';
import { addAnswer, getInvoiceFile, getOrder } from './orders.ts';

// Всё, что приходит снаружи, проверяется схемой. Номер заявки и позиция
// уходят в SQL только параметрами ($1, $2), никогда строкой.
const OrderParams = z.object({ number: z.string().regex(/^\d{1,12}$/) });
const ItemParams = OrderParams.extend({ position: z.coerce.number().int().min(1).max(10_000) });
const AnswerBody = z.object({ choice: z.string().trim().min(1).max(200) });

export interface AppDeps {
  db: pg.Pool;
  invoicesDir: string;
  logLevel?: string;
}

export async function buildApp({ db, invoicesDir, logLevel = 'info' }: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: logLevel, redact: ['req.headers.authorization', 'req.headers.cookie'] },
    trustProxy: true, // за nginx: настоящий IP клиента для лимита запросов берём из X-Forwarded-For
    bodyLimit: 4 * 1024,
  });

  await app.register(rateLimit, { global: false });

  app.setErrorHandler<Error & { statusCode?: number; code?: string }>((err, req, reply) => {
    if (err instanceof z.ZodError) {
      return reply.code(400).send({ error: 'bad_request', details: err.issues.map((i) => i.message) });
    }
    if (err.statusCode && err.statusCode < 500) {
      return reply.code(err.statusCode).send({ error: err.code ?? 'bad_request' });
    }
    req.log.error({ err }, 'unhandled error');
    // наружу без деталей: стек и SQL остаются только в логе
    return reply.code(500).send({ error: 'internal_error' });
  });

  // Проверка живости для healthcheck в compose и оркестраторах: процесс жив и база отвечает.
  app.get('/api/health', async (_req, reply) => {
    try {
      await db.query('SELECT 1');
      return { status: 'ok' };
    } catch {
      return reply.code(503).send({ status: 'db_unavailable' });
    }
  });

  app.get('/api/orders/:number', async (req, reply) => {
    const { number } = OrderParams.parse(req.params);
    const order = await getOrder(db, number);
    if (!order) return reply.code(404).send({ error: 'order_not_found' });
    reply.header('Cache-Control', 'no-store');
    return order;
  });

  app.get('/api/orders/:number/invoice', async (req, reply) => {
    const { number } = OrderParams.parse(req.params);
    const invoice = await getInvoiceFile(db, number);
    if (!invoice) return reply.code(404).send({ error: 'invoice_not_found' });

    // Ключ файла берётся из базы, а не из запроса. basename дополнительно отсекает "../".
    const file = path.join(invoicesDir, path.basename(invoice.storageKey));
    try {
      await access(file);
    } catch {
      req.log.error({ file }, 'invoice file missing');
      return reply.code(404).send({ error: 'invoice_file_missing' });
    }
    const downloadName = `schet-${invoice.number}.pdf`.replace(/[^\w.-]/g, '_');
    return reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="${downloadName}"`)
      .header('Cache-Control', 'private, no-store')
      .send(createReadStream(file));
  });

  app.post(
    '/api/orders/:number/items/:position/answers',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const { number, position } = ItemParams.parse(req.params);
      const { choice } = AnswerBody.parse(req.body);
      const result = await addAnswer(db, number, position, choice);
      if (!result.ok) {
        return result.reason === 'not_found'
          ? reply.code(404).send({ error: 'item_not_found' })
          : reply.code(409).send({ error: 'item_not_pending' });
      }
      return reply.code(201).send(result.answer);
    },
  );

  return app;
}
