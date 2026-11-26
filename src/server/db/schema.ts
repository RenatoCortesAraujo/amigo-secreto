import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  jsonb,
  primaryKey,
} from "drizzle-orm/pg-core";
export const eventos = pgTable("evento", {
  id: uuid().primaryKey().defaultRandom(),
  dono: text().notNull(),
  nome: text().notNull(),
  versao: integer().notNull().default(1),
  regras: jsonb().notNull().default([]),
});
export const pessoasEvento = pgTable(
  "pessoa",
  {
    evento: uuid().notNull(),
    id: uuid().notNull(),
    nome: text().notNull(),
    email: text().notNull(),
    participa: boolean().notNull(),
    responsavel: uuid(),
    contatoId: uuid("contato_id"),
    nucleo: text(),
    crianca: boolean().notNull().default(false),
    semEmailProprio: boolean("sem_email_proprio").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.evento, t.id] })],
);
export const sorteios = pgTable("sorteio", {
  id: uuid().primaryKey().defaultRandom(),
  evento: uuid().notNull().unique(),
  versao: integer().notNull(),
  minimo: integer().notNull(),
  aceite: boolean().notNull(),
});
export const paresSorteio = pgTable(
  "par",
  {
    evento: uuid().notNull(),
    sorteio: uuid().notNull(),
    doador: uuid().notNull(),
    recebedor: uuid().notNull(),
  },
  (t) => [primaryKey({ columns: [t.sorteio, t.doador] })],
);
