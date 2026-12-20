-- Схема кабинета покупателя.
-- Деньги храним в копейках (bigint), количество в numeric: бывают метры и килограммы.

CREATE TABLE payers (
  id           bigserial PRIMARY KEY,
  name         text    NOT NULL,
  inn          text    NOT NULL CHECK (inn ~ '^\d{10}(\d{2})?$'),
  kpp          text             CHECK (kpp ~ '^\d{9}$'),
  address      text,
  email        text,
  is_fictional boolean NOT NULL DEFAULT false,
  note         text
);

-- Две независимые оси статуса: этап обработки заявки и оплата.
CREATE TABLE orders (
  id              bigserial PRIMARY KEY,
  number          text        NOT NULL UNIQUE,
  payer_id        bigint      NOT NULL REFERENCES payers (id),
  currency        char(3)     NOT NULL DEFAULT 'RUB',
  stage           text        NOT NULL
                  CHECK (stage IN ('received', 'matching', 'invoiced', 'assembling', 'shipped')),
  payment_status  text        NOT NULL
                  CHECK (payment_status IN ('not_invoiced', 'unpaid', 'checking', 'paid')),
  processing_note text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  id                 bigserial PRIMARY KEY,
  order_id           bigint        NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  position           integer       NOT NULL CHECK (position > 0),
  client_name        text          NOT NULL,
  supplier_name      text,
  supplier_sku       text,
  quantity           numeric(12,3) NOT NULL CHECK (quantity > 0),
  unit               text          NOT NULL,
  unit_price_kopecks bigint                 CHECK (unit_price_kopecks >= 0),
  -- сумму строки считает база, а не приложение: она не может разойтись с ценой
  line_total_kopecks bigint GENERATED ALWAYS AS (round(quantity * unit_price_kopecks)::bigint) STORED,
  shipping_eta       text,
  status             text          NOT NULL CHECK (status IN ('matched', 'pending')),
  UNIQUE (order_id, position),
  -- подобранная позиция обязана иметь товар и цену, неподобранная не должна их иметь
  CHECK (
    (status = 'matched' AND supplier_name IS NOT NULL AND unit_price_kopecks IS NOT NULL)
    OR (status = 'pending' AND unit_price_kopecks IS NULL)
  )
);

CREATE TABLE invoices (
  id           bigserial PRIMARY KEY,
  order_id     bigint      NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  number       text        NOT NULL UNIQUE,
  filename     text        NOT NULL,
  -- имя файла в хранилище счетов; путь никогда не приходит от пользователя
  storage_key  text        NOT NULL,
  is_training  boolean     NOT NULL DEFAULT false,
  note         text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Ответы покупателя на вопросы менеджера по позициям.
CREATE TABLE buyer_answers (
  id         bigserial PRIMARY KEY,
  order_id   bigint      NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  item_id    bigint      NOT NULL REFERENCES order_items (id) ON DELETE CASCADE,
  choice     text        NOT NULL CHECK (length(choice) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX order_items_order_idx   ON order_items (order_id, position);
CREATE INDEX invoices_order_idx      ON invoices (order_id);
CREATE INDEX buyer_answers_order_idx ON buyer_answers (order_id, created_at DESC);
