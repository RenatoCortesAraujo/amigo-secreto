import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync } from "node:fs";
mkdirSync(".local", { recursive: true });
const db = new EmbeddedPostgres({
  databaseDir: ".local/postgres",
  user: "familia",
  password: "local-ficticio",
  port: 55438,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
});
if (!existsSync(".local/postgres/PG_VERSION")) await db.initialise();
if (process.platform === "win32") {
  const { pg_ctl } = await import("@embedded-postgres/windows-x64");
  const { execFileSync, spawnSync } = await import("node:child_process");
  if(spawnSync(pg_ctl,["-D",".local/postgres","status"],{stdio:"ignore"}).status===0){
    console.log("O cluster local já está em execução.");
    process.exit(0);
  }
  execFileSync(
    pg_ctl,
    [
      "-D",
      ".local/postgres",
      "-l",
      ".local/postgres.log",
      "-o",
      "-p 55438 -h 127.0.0.1",
      "-w",
      "start",
    ],
    { stdio: "inherit" },
  );
  console.log("PostgreSQL iniciado em segundo plano.");
  process.exit(0);
}
await db.start();
console.log("PostgreSQL local disponível em 55438");
await new Promise((resolve) => process.once("SIGINT", resolve));
await db.stop();
