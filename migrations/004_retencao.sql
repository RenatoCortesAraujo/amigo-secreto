alter table evento add column atualizado_em timestamptz not null default now();
create function atualizar_data_evento() returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;
create trigger evento_editado before update on evento for each row execute function atualizar_data_evento();
