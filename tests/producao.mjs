import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as esperar } from "node:timers/promises";
const base = "http://127.0.0.1:3318";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3318"],
  {
    env: { ...process.env, NODE_ENV: "production", BETTER_AUTH_URL: base },
    stdio: "ignore",
  },
);
try {
  let pronto = false;
  for (let i = 0; i < 80 && server.exitCode === null; i++) {
    try {
      pronto = (await fetch(base)).ok;
    } catch {}
    if (pronto) break;
    await esperar(150);
  }
  assert.ok(pronto && server.exitCode === null);
  const cookie = { cookie: "perfil-local=ana" };
  assert.equal(
    (await fetch(base + "/api/local", { method: "POST" })).status,
    404,
  );
  assert.equal(
    (await fetch(base + "/api/caixa?id=ficticio", { headers: cookie })).status,
    404,
  );
  assert.equal((await fetch(base + "/eventos/ficticio/caixa")).status, 404);
  assert.equal(
    (await fetch(base + "/api/familia", { headers: cookie })).status,
    401,
  );
  assert.equal(
    (await fetch(base + "/api/email-diagnostico", { headers: cookie })).status,
    401,
  );
  console.log(
    "Build de produção: login de teste e caixa indisponíveis; evento exige sessão.",
  );
} finally {
  server.kill();
}
