import { z } from 'zod';

// Формат учебного order.json. Данные проверяются перед записью в базу:
// битый файл не должен частично попасть в таблицы.
const Kopecks = z.number().int().nonnegative();

export const SeedOrder = z.object({
  number: z.string().regex(/^\d{1,12}$/),
  paymentStatus: z.enum(['not_invoiced', 'unpaid', 'checking', 'paid']),
  currency: z.literal('RUB'),
  totalKopecks: Kopecks,
  processingNote: z.string().optional(),
  payer: z.object({
    name: z.string().min(1),
    inn: z.string(),
    kpp: z.string(),
    address: z.string(),
    email: z.string(),
    isFictional: z.boolean(),
    note: z.string(),
  }),
  invoice: z.object({
    number: z.string().min(1),
    filename: z.string().regex(/^[\w.-]+\.pdf$/),
    isTraining: z.boolean(),
    note: z.string(),
  }),
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        clientName: z.string().min(1),
        supplierName: z.string().nullable(),
        supplierSku: z.string().nullable(),
        quantity: z.number().positive(),
        unit: z.string().min(1),
        unitPriceKopecks: Kopecks.nullable(),
        lineTotalKopecks: Kopecks.nullable(),
        shippingEta: z.string().nullable(),
        status: z.enum(['matched', 'pending']),
      }),
    )
    .min(1),
});

export type SeedOrder = z.infer<typeof SeedOrder>;
