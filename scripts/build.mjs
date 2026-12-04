import { spawnSync } from "node:child_process";

if (process.env.VERCEL_ENV === "production") {
  console.log("Applying production database migrations...");
  const migration = spawnSync(process.execPath, ["scripts/migrate.mjs"], {
    stdio: "inherit",
  });
  if (migration.error) throw migration.error;
  if (migration.status !== 0) process.exit(migration.status ?? 1);
}

const build = spawnSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", "build"],
  { stdio: "inherit" },
);
if (build.error) throw build.error;
process.exit(build.status ?? 1);
