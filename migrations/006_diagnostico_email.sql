alter table entrega add column if not exists erro_codigo text;
alter table entrega add column if not exists erro_etapa text;

-- Lease persistido: funciona também com conexões transacionais (Neon/PgBouncer).
create table if not exists transporte_email (
  id integer primary key check (id = 1),
  reserva uuid,
  ate timestamptz,
  proximo timestamptz not null default now()
);
insert into transporte_email(id) values (1) on conflict do nothing;
