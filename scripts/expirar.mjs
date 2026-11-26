import pg from "pg";
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  const result = await db.query(`delete from evento v where
 (not exists(select 1 from sorteio s where s.evento=v.id) and v.atualizado_em < now()-interval '90 days')
 or ((select max(e.validade) from entrega e join sorteio s on s.id=e.sorteio where s.evento=v.id) < now()-interval '30 days')`);
  console.log("Eventos expirados removidos:", result.rowCount);
} finally {
  await db.end();
}
