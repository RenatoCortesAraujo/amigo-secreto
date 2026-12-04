import pg from "pg";
import { readFile, readdir } from "node:fs/promises";
const db = new pg.Client({
  connectionString:\n    process.env.DIRECT_URL ||\n    process.env.DATABASE_URL_UNPOOLED ||\n    process.env.POSTGRES_URL_NON_POOLING ||\n    process.env.DATABASE_URL,
});
await db.connect();
try {
  await db.query("begin");
  await db.query("select pg_advisory_xact_lock(627254)");
  await db.query(
    "create table if not exists migrations(nome text primary key)",
  );
  for (const nome of (await readdir("migrations")).sort()) {
    if (
      (await db.query("select 1 from migrations where nome=$1", [nome]))
        .rowCount
    )
      continue;
    await db.query(await readFile("migrations/" + nome, "utf8"));
    await db.query("insert into migrations values ($1)", [nome]);
  }
  await db.query("commit");
} finally {
  await db.end();
}
