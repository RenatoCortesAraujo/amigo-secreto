import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createCipheriv, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";

const env = {
  DELIVERY_KEY: "ab".repeat(32),
  EMAILJS_SERVICE_ID: "service_teste",
  EMAILJS_TEMPLATE_ID: "template_teste",
  EMAILJS_PUBLIC_KEY: "public_teste",
  EMAILJS_PRIVATE_KEY: "private_teste",
  BETTER_AUTH_URL: "https://amigo.example.test",
  VERCEL_ENV: "production",
};
Object.assign(process.env, env);
let chamadas = [],
  entrega;
globalThis.poolTeste = {
  query: async (sql, args = []) => {
    chamadas.push({ sql, args });
    if (sql.includes("returning id")) return { rowCount: 1, rows: [{ id: 1 }] };
    if (sql.includes("returning *")) return { rows: [entrega], rowCount: 1 };
    if (sql.includes(" as ms ")) return { rows: [{ ms: 0 }], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  },
};
const base =
  "data:text/javascript," +
  encodeURIComponent(
    "export const pool=globalThis.poolTeste; export const local=false; export class Falha extends Error { constructor(m,status){super(m);this.status=status;} }",
  );
const hook = registerHooks({
  resolve(specifier, context, next) {
    if (
      context.parentURL?.includes("/src/server/entrega.ts") &&
      specifier === "./base"
    )
      return { url: base, shortCircuit: true };
    if (
      context.parentURL?.includes("/src/server/entrega.ts") &&
      specifier === "./emailjs"
    )
      return {
        url: new URL("../src/server/emailjs.ts", import.meta.url).href,
        shortCircuit: true,
      };
    return next(specifier, context);
  },
});
const { enviar } = await import("../src/server/entrega.ts");
test.after(() => hook.deregister());
function envelope() {
  const iv = randomBytes(12),
    cipher = createCipheriv(
      "aes-256-gcm",
      Buffer.from(env.DELIVERY_KEY, "hex"),
      iv,
    );
  const bytes = Buffer.concat([
    cipher.update(
      JSON.stringify({
        assunto: "Amigo secreto de Teste",
        link: env.BETTER_AUTH_URL + "/revelar#" + "x".repeat(43),
      }),
    ),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64");
}
test.beforeEach((t) => {
  chamadas = [];
  entrega = {
    id: "entrega-ficticia",
    email: "teste@example.test",
    conteudo: envelope(),
  };
  t.mock.method(globalThis, "fetch", async () => {
    throw Error("rede bloqueada");
  });
  t.mock.method(console, "error", () => {});
});
test("envelope inv�lido n�o chega ao provedor e registra diagn�stico seguro", async () => {
  entrega.conteudo = "corrompido";
  await enviar("evento-ficticio");
  assert.equal(fetch.mock.calls.length, 0);
  const falha = chamadas.find((c) => c.sql.includes("estado=$3"));
  assert.deepEqual(falha.args.slice(2), [
    "falha",
    "ENVELOPE_CRIPTOGRAFIA",
    "envelope",
  ]);
  assert.ok(chamadas.some((c) => c.sql.includes("reserva=null where id=1")));
});
test("resposta incerta conserva conte�do e solicita confer�ncia, sem repetir a API", async () => {
  await enviar("evento-ficticio");
  assert.equal(fetch.mock.calls.length, 1);
  const falha = chamadas.find((c) => c.sql.includes("estado=$3"));
  assert.deepEqual(falha.args.slice(2), [
    "verificar",
    "RESPOSTA_INCERTA",
    "provedor",
  ]);
  assert.ok(!chamadas.some((c) => c.sql.includes("estado='aceito'")));
});
test("somente aceita��o confirmada descarta o conte�do criptografado", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("OK"));
  await enviar("evento-ficticio");
  assert.equal(fetch.mock.calls.length, 1);
  assert.ok(
    chamadas.some((c) => c.sql.includes("estado='aceito',conteudo=null")),
  );
});
