import { test } from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import {
  abrirConvite,
  chaveEntrega,
  configurarEmailJS,
  enviarEmailJS,
  FalhaEmail,
} from "../src/server/emailjs.ts";

const env = {
  DELIVERY_KEY: "ab".repeat(32),
  VERCEL_ENV: "production",
  EMAILJS_SERVICE_ID: "service_ficticio",
  EMAILJS_TEMPLATE_ID: "template_ficticio",
  EMAILJS_PUBLIC_KEY: "publica_ficticia",
  EMAILJS_PRIVATE_KEY: "privada_ficticia",
  BETTER_AUTH_URL: "https://amigo.example.test",
};
const convite = {
  assunto: "Amigo secreto de Pessoa Fictícia",
  link: env.BETTER_AUTH_URL + "/revelar#" + "x".repeat(43),
};
function proteger() {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", chaveEntrega(env), iv);
  const bytes = Buffer.concat([
    cipher.update(JSON.stringify(convite)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64");
}
test.beforeEach((t) =>
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Rede bloqueada");
  }),
);

test("configuração incompleta e preview são bloqueados antes da rede", async () => {
  for (const flags of [
    { EMAILJS_PRIVATE_KEY: "" },
    { EMAILJS_SERVICE_ID: '"service_copiado"' },
    { VERCEL_ENV: "preview" },
  ])
    await assert.rejects(
      enviarEmailJS(convite, "teste@example.test", { ...env, ...flags }),
      FalhaEmail,
    );
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(
    configurarEmailJS({ ...env, EMAILJS_PUBLIC_KEY: " publica_ficticia\n" })
      .publicKey,
    "publica_ficticia",
  );
});
test("criptografia preserva o envelope e identifica chave trocada sem revelar o token", () => {
  const conteudo = proteger();
  assert.deepEqual(abrirConvite(conteudo, env), convite);
  for (const valor of ["", "zz".repeat(32)])
    assert.throws(() => chaveEntrega({ DELIVERY_KEY: valor }));
  assert.throws(
    () => abrirConvite(conteudo, { ...env, DELIVERY_KEY: "cd".repeat(32) }),
    (e) =>
      e.codigo === "ENVELOPE_CRIPTOGRAFIA" && !e.message.includes(convite.link),
  );
});
test("payload usa os quatro parâmetros do template natalino e um destinatário", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.emailjs.com/api/v1.0/email/send");
    assert.ok(options.signal instanceof AbortSignal);
    const body = JSON.parse(options.body);
    assert.equal(body.accessToken, env.EMAILJS_PRIVATE_KEY);
    assert.deepEqual(body.template_params, {
      to_email: "teste@example.test",
      assunto: convite.assunto,
      nome: "Pessoa Fictícia",
      link: convite.link,
    });
    assert.equal(body.service_id, env.EMAILJS_SERVICE_ID);
    assert.equal(body.template_id, env.EMAILJS_TEMPLATE_ID);
    assert.equal(body.user_id, env.EMAILJS_PUBLIC_KEY);
    return new Response("OK");
  });
  await enviarEmailJS(convite, "teste@example.test", env);
  assert.equal(fetch.mock.calls.length, 1);
});
test("classifica recusas sem propagar texto privado do provedor", async (t) => {
  for (const [status, texto, codigo] of [
    [
      403,
      "API calls are disabled for non-browser applications",
      "EMAILJS_SERVIDOR_BLOQUEADO",
    ],
    [412, "Gmail authentication invalid_grant", "GMAIL_CONEXAO"],
    [400, "template not found", "EMAILJS_TEMPLATE"],
    [401, "invalid key", "EMAILJS_CREDENCIAIS"],
    [429, "quota", "EMAILJS_LIMITE"],
  ]) {
    t.mock.method(
      globalThis,
      "fetch",
      async () => new Response(texto + " " + convite.link, { status }),
    );
    await assert.rejects(
      enviarEmailJS(convite, "teste@example.test", env),
      (e) => e.codigo === codigo && !e.message.includes(convite.link),
    );
  }
});
test("timeout, falha de rede e erro 500 exigem verificação sem reenvio automático", async (t) => {
  for (const executar of [
    async () => {
      throw new Error("timeout");
    },
    async () => new Response("erro", { status: 500 }),
  ]) {
    t.mock.method(globalThis, "fetch", executar);
    await assert.rejects(
      enviarEmailJS(convite, "teste@example.test", env),
      (e) => e.incerta === true,
    );
    assert.equal(fetch.mock.calls.length, 1);
  }
});
test("link de outra instalação é rejeitado; teste sintético não contém token real", async (t) => {
  await assert.rejects(
    enviarEmailJS(
      {
        ...convite,
        link: "https://outra.example.test/revelar#" + "x".repeat(43),
      },
      "teste@example.test",
      env,
    ),
  );
  assert.equal(fetch.mock.calls.length, 0);
  t.mock.method(globalThis, "fetch", async () => new Response("OK"));
  await enviarEmailJS(
    { assunto: "Teste", link: env.BETTER_AUTH_URL + "/#exemplo-familia" },
    "teste@example.test",
    env,
    true,
  );
});
