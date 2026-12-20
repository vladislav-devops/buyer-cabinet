-- Роль приложения: только то, что нужно API. Схему менять не может,
-- заявки и позиции только читает, писать может лишь ответы покупателя.
-- Пароль роли задаёт скрипт миграции из переменной окружения.

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'cabinet_app') THEN
    CREATE ROLE cabinet_app LOGIN;
  END IF;
END
$$;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO cabinet_app;

GRANT SELECT ON payers, orders, order_items, invoices, buyer_answers TO cabinet_app;
GRANT INSERT ON buyer_answers TO cabinet_app;
GRANT USAGE ON SEQUENCE buyer_answers_id_seq TO cabinet_app;
