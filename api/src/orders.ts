import type pg from 'pg';

// Ответ API повторяет форму order.json, чтобы фронт работал с одним типом
// и в статическом демо (снимок), и с живым API.

export interface OrderDto {
  number: string;
  stage: string;
  paymentStatus: string;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: {
    name: string; inn: string; kpp: string | null; address: string | null;
    email: string | null; isFictional: boolean; note: string | null;
  };
  invoice: { number: string; filename: string; url: string; isTraining: boolean; note: string | null } | null;
  items: {
    id: number; clientName: string; supplierName: string | null; supplierSku: string | null;
    quantity: number; unit: string; unitPriceKopecks: number | null; lineTotalKopecks: number | null;
    shippingEta: string | null; status: 'matched' | 'pending';
  }[];
  processingNote: string | null;
  answers: { itemId: number; choice: string; createdAt: string }[];
}

// pg отдаёт bigint и numeric строками, чтобы не терять точность. Наши суммы
// укладываются в Number.MAX_SAFE_INTEGER, поэтому приводим явно.
const num = (v: string | null): number | null => (v === null ? null : Number(v));

export async function getOrder(db: pg.Pool, number: string): Promise<OrderDto | null> {
  const head = await db.query(
    `SELECT o.id, o.number, o.stage, o.payment_status, o.currency, o.processing_note,
            p.name, p.inn, p.kpp, p.address, p.email, p.is_fictional, p.note AS payer_note
       FROM orders o JOIN payers p ON p.id = o.payer_id
      WHERE o.number = $1`,
    [number],
  );
  if (head.rowCount === 0) return null;
  const o = head.rows[0];

  const [items, invoice, answers] = await Promise.all([
    db.query(
      `SELECT position, client_name, supplier_name, supplier_sku, quantity, unit,
              unit_price_kopecks, line_total_kopecks, shipping_eta, status
         FROM order_items WHERE order_id = $1 ORDER BY position`,
      [o.id],
    ),
    db.query(
      `SELECT number, filename, is_training, note FROM invoices
        WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [o.id],
    ),
    db.query(
      `SELECT i.position, a.choice, a.created_at
         FROM buyer_answers a JOIN order_items i ON i.id = a.item_id
        WHERE a.order_id = $1 ORDER BY a.created_at DESC`,
      [o.id],
    ),
  ]);

  const rows = items.rows.map((r) => ({
    id: r.position as number,
    clientName: r.client_name as string,
    supplierName: r.supplier_name as string | null,
    supplierSku: r.supplier_sku as string | null,
    quantity: Number(r.quantity),
    unit: r.unit as string,
    unitPriceKopecks: num(r.unit_price_kopecks),
    lineTotalKopecks: num(r.line_total_kopecks),
    shippingEta: r.shipping_eta as string | null,
    status: r.status as 'matched' | 'pending',
  }));
  const matched = rows.filter((r) => r.status === 'matched');
  const inv = invoice.rows[0];

  return {
    number: o.number,
    stage: o.stage,
    paymentStatus: o.payment_status,
    processedCount: matched.length,
    totalCount: rows.length,
    currency: o.currency,
    totalKopecks: matched.reduce((s, r) => s + (r.lineTotalKopecks ?? 0), 0),
    payer: {
      name: o.name, inn: o.inn, kpp: o.kpp, address: o.address,
      email: o.email, isFictional: o.is_fictional, note: o.payer_note,
    },
    invoice: inv
      ? {
          number: inv.number,
          filename: inv.filename,
          url: `/api/orders/${encodeURIComponent(o.number)}/invoice`,
          isTraining: inv.is_training,
          note: inv.note,
        }
      : null,
    items: rows,
    processingNote: o.processing_note,
    answers: answers.rows.map((a) => ({
      itemId: a.position as number,
      choice: a.choice as string,
      createdAt: (a.created_at as Date).toISOString(),
    })),
  };
}

export async function getInvoiceFile(
  db: pg.Pool,
  number: string,
): Promise<{ number: string; storageKey: string } | null> {
  const r = await db.query(
    `SELECT i.number, i.storage_key FROM invoices i JOIN orders o ON o.id = i.order_id
      WHERE o.number = $1 ORDER BY i.created_at DESC LIMIT 1`,
    [number],
  );
  return r.rowCount ? { number: r.rows[0].number, storageKey: r.rows[0].storage_key } : null;
}

export type AnswerResult =
  | { ok: true; answer: { itemId: number; choice: string; createdAt: string } }
  | { ok: false; reason: 'not_found' | 'not_pending' };

export async function addAnswer(db: pg.Pool, number: string, position: number, choice: string): Promise<AnswerResult> {
  const item = await db.query(
    `SELECT i.id, i.order_id, i.status FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE o.number = $1 AND i.position = $2`,
    [number, position],
  );
  if (item.rowCount === 0) return { ok: false, reason: 'not_found' };
  // Отвечать имеет смысл только по позиции, которая ещё в подборе.
  if (item.rows[0].status !== 'pending') return { ok: false, reason: 'not_pending' };

  const ins = await db.query(
    `INSERT INTO buyer_answers (order_id, item_id, choice) VALUES ($1, $2, $3) RETURNING created_at`,
    [item.rows[0].order_id, item.rows[0].id, choice],
  );
  return { ok: true, answer: { itemId: position, choice, createdAt: (ins.rows[0].created_at as Date).toISOString() } };
}
