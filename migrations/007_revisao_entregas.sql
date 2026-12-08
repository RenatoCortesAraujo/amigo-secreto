alter table entrega add column if not exists revisada_em timestamptz;
alter table entrega add column if not exists revisada_por text;
