alter table pessoa add column crianca boolean not null default false, add column sem_email_proprio boolean not null default false;
alter table pessoa add check ((not crianca and not sem_email_proprio) or responsavel is not null), add check (id <> responsavel);
alter table entrega add check (estado in ('pendente','falha','aceito','verificar'));
