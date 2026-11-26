alter table pessoa add column contato_id uuid;
alter table pessoa add constraint pessoa_contato_do_evento
  foreign key (evento,contato_id) references pessoa(evento,id) deferrable initially deferred;
