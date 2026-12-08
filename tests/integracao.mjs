import assert from "node:assert/strict";
import pg from "pg";
import { randomUUID } from "node:crypto";
const url = process.env.BETTER_AUTH_URL;
assert.equal(new URL(url).hostname, "localhost");
const conn = new URL(process.env.DATABASE_URL);
assert.equal(conn.hostname, "127.0.0.1");
assert.equal(conn.port, "55438");
const db = new pg.Client({ connectionString: conn.href });
await db.connect();
const api = (path, body, perfil = "ana") =>
  fetch(url + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      cookie: "perfil-local=" + perfil,
    },
    body: body && JSON.stringify(body),
  });
async function ok(r) {
  assert.equal(r.status, 200, await r.clone().text());
  return r.json();
}
const pessoa = (nome, email = nome + "@example.test", extras = {}) => ({
  id: randomUUID(),
  nome,
  email,
  participa: true,
  ...extras,
});
let evento;
try {
  const mae = pessoa("Ana", "ana-" + randomUUID() + "@example.test"),
    pessoas = [
      mae,
      ...["Bia", "Clara"].map((n) =>
        pessoa(n, mae.email, { responsavelId: mae.id }),
      ),
      pessoa("Dora"),
      pessoa("Eva"),
    ];
  let p = await ok(
    await api("familia", {
      acao: "criar",
      nome: "Família fictícia " + randomUUID().slice(0, 6),
    }),
  );
  evento = p.id;
  async function agir(acao, extra = {}) {
    return api("familia", { id: evento, versao: p.versao, acao, ...extra });
  }
  p = await ok(await agir("editar", { pessoas, regras: [] }));
  assert.equal(p.diagnostico.quemPresenteia.length, 3);
  assert.equal(p.diagnostico.quemPodeReceber.length, 2);
  assert.equal((await agir("confirmar")).status, 409);
  pessoas.push(pessoa("Fábio"));
  p = await ok(await agir("editar", { pessoas, regras: [] }));
  assert.equal(p.diagnostico.estado, "possivel");
  assert.equal((await api("familia?id=" + evento, null, "rui")).status, 404);
  // Restrição exclusiva dos dados desta família para provocar rollback entre inserções.
  const constraint = "teste_" + evento.replaceAll("-", "");
  await db.query(
    "alter table entrega add constraint " +
      constraint +
      " check (email <> '" +
      mae.email +
      "' or doador <> '" +
      mae.id +
      "')",
  );
  assert.equal((await agir("confirmar")).status, 500);
  assert.equal(
    (
      await db.query("select count(*)::int n from sorteio where evento=$1", [
        evento,
      ])
    ).rows[0].n,
    0,
  );
  await db.query("alter table entrega drop constraint " + constraint);
  await db.query(
    "alter table caixa add constraint " +
      constraint +
      " check (email <> '" +
      mae.email +
      "') not valid",
  );
  let resultados;
  try {
    resultados = await Promise.all([agir("confirmar"), agir("confirmar")]);
    for (const r of resultados) await ok(r);
  } finally {
    await db.query("alter table caixa drop constraint " + constraint);
  }
  const situacao = async () =>
    (
      await db.query(
        "select s.id,p.doador,p.recebedor,e.estado from sorteio s join par p on p.sorteio=s.id join entrega e on e.sorteio=s.id and e.doador=p.doador and e.inicial where s.evento=$1 order by p.doador",
        [evento],
      )
    ).rows;
  const antes = await situacao();
  assert.equal(antes.length, 6);
  assert.equal(new Set(antes.map((x) => x.id)).size, 1);
  assert.equal(new Set(antes.map((x) => x.doador)).size, 6);
  assert.equal(new Set(antes.map((x) => x.recebedor)).size, 6);
  assert.equal(antes.filter((x) => x.estado === "falha").length, 3);
  const diagnosticoEmail = await ok(await api("email-diagnostico"));
  assert.equal(diagnosticoEmail.envelopes.ENVELOPE_OK, 3);
  assert.ok(!JSON.stringify(diagnosticoEmail).includes(mae.email));
  assert.ok(!JSON.stringify(diagnosticoEmail).includes("/revelar"));
  assert.deepEqual(await situacao(), antes);
  const diagnosticoRui = await ok(await api("email-diagnostico", null, "rui"));
  assert.equal(diagnosticoRui.pendentes, 0);
  assert.equal((await api("email-diagnostico", null, "visitante")).status, 401);
  const envelopesAntes = (
    await db.query("select id,hash from entrega where sorteio=$1 order by id", [
      antes[0].id,
    ])
  ).rows;
  await db.query(
    "update entrega set estado='verificar',primeira=now()-interval '48 hours' where sorteio=$1 and estado='falha'",
    [antes[0].id],
  );
  await ok(await agir("retomar"));
  assert.equal(
    (await situacao()).filter((x) => x.estado === "verificar").length,
    3,
  );
  assert.equal((await agir("retomar", { revisado: "sim" })).status, 400);
  assert.equal(
    (
      await api(
        "familia",
        { id: evento, versao: p.versao, acao: "retomar", revisado: true },
        "rui",
      )
    ).status,
    404,
  );
  const versaoAntesRevisao = p.versao;
  p = await ok(await agir("retomar", { revisado: true }));
  assert.equal(p.versao, versaoAntesRevisao + 1);
  assert.equal(
    (await agir("retomar", { versao: versaoAntesRevisao, revisado: true }))
      .status,
    409,
  );
  const revisadas = (
    await db.query(
      "select count(*)::int n from entrega where sorteio=$1 and revisada_por='local:ana' and revisada_em is not null",
      [antes[0].id],
    )
  ).rows[0].n;
  assert.equal(revisadas, 3);
  assert.deepEqual(
    (
      await db.query(
        "select id,hash from entrega where sorteio=$1 order by id",
        [antes[0].id],
      )
    ).rows,
    envelopesAntes,
  );
  console.log(
    "Revisão explícita: mesmos links e pares; autorização, auditoria e bloqueio de repetição verificados.",
  );
  const depois = await situacao();
  assert.deepEqual(
    depois,
    antes.map((x) => ({ ...x, estado: "aceito" })),
  );
  let { mensagens } = await ok(await api("caixa?id=" + evento));
  const familia = mensagens.filter((m) => m.email === mae.email);
  assert.equal(familia.length, 3);
  const revelar = (m) =>
    api("revelar", { token: new URL(m.link).hash.slice(1) });
  for (const m of familia) {
    const capa = await ok(
      await api("revelar", {
        token: new URL(m.link).hash.slice(1),
        envelope: true,
      }),
    );
    assert.deepEqual(Object.keys(capa).sort(), ["doador", "evento"]);
    assert.equal(m.assunto, "Amigo secreto de " + capa.doador);
    const r = await ok(await revelar(m));
    assert.equal(m.assunto, "Amigo secreto de " + r.doador);
    assert.equal(
      r.recebedor,
      pessoas.find(
        (p) =>
          p.id ===
          antes.find(
            (x) => x.doador === pessoas.find((p) => p.nome === r.doador).id,
          ).recebedor,
      ).nome,
    );
  }
  p = await ok(
    await agir("corrigir", { ids: [mae.id], email: "novo@example.test" }),
  );
  assert.equal(
    (await revelar(familia.find((m) => m.assunto.endsWith("Ana")))).status,
    404,
  );
  await ok(await revelar(familia.find((m) => m.assunto.endsWith("Bia"))));
  const atualizadas = await ok(await api("caixa?id=" + evento));
  const nova = atualizadas.mensagens.find(
    (m) => m.email === "novo@example.test",
  );
  const novoResultado = await ok(await revelar(nova));
  assert.equal(novoResultado.doador, mae.nome);
  assert.equal(
    novoResultado.recebedor,
    pessoas.find(
      (p) => p.id === antes.find((x) => x.doador === mae.id).recebedor,
    ).nome,
  );
  assert.equal(
    (
      await api(
        "familia",
        {
          id: evento,
          versao: p.versao,
          acao: "corrigir",
          ids: [mae.id],
          email: "outra@example.test",
        },
        "rui",
      )
    ).status,
    404,
  );
  console.log(
    "PostgreSQL: 1 sorteio, 6 doadores, 6 destinatários, 6 entregas iniciais. Rollback, concorrência, retomada, autorização e revogação verificados.",
  );
  const trio = pessoas.slice(3);
  p = await ok(
    await api("familia", { acao: "criar", nome: "Preferências fictícias" }),
  );
  evento = p.id;
  const [a, b] = trio;
  const dados = {
    pessoas: trio,
    regras: [
      { de: a.id, para: b.id, tipo: "bloquear" },
      { de: b.id, para: a.id, tipo: "evitar" },
    ],
  };
  p = await ok(await agir("editar", dados));
  const versao = p.versao;
  assert.equal(p.diagnostico.minimoDeParesIndesejados, 1);
  assert.equal((await agir("confirmar")).status, 409);
  p = await ok(await agir("editar", dados));
  assert.equal((await agir("confirmar", { versao, aceite: true })).status, 409);
  await ok(await agir("confirmar", { aceite: true }));
  console.log("Aceite obrigatório e versão desatualizada verificados.");
  const repetido = "Encontro " + randomUUID().slice(0, 8);
  const vazio = await ok(
    await api("familia", { acao: "criar", nome: repetido }),
  );
  p = await ok(await api("familia", { acao: "criar", nome: repetido }));
  evento = p.id;
  const irene = pessoa("Irene"),
    iris = pessoa("Íris", "");
  p = await ok(await agir("editar", { pessoas: [irene, iris], regras: [] }));
  assert.equal(p.diagnostico.estado, "possivel");
  assert.equal((await agir("confirmar")).status, 409);
  iris.email = irene.email;
  iris.contatoId = irene.id;
  p = await ok(await agir("editar", { pessoas: [irene, iris], regras: [] }));
  const cadastrada = p.pessoas.find((p) => p.id === iris.id);
  assert.equal(cadastrada.contatoId, irene.id);
  assert.equal(cadastrada.responsavelId, null);
  p = await ok(await agir("confirmar"));
  assert.equal(p.entregas.length, 2);
  const lista = await ok(await api("familia"));
  assert.equal(lista.organizador, "Ana");
  const homonimos = lista.eventos.filter((v) => v.nome === repetido);
  assert.deepEqual(
    homonimos.map((v) => [v.id, v.participantes, v.confirmado]),
    [
      [evento, 2, true],
      [vazio.id, 0, false],
    ],
  );
  assert.ok(
    Date.parse(homonimos[0].atualizadoEm) >=
      Date.parse(homonimos[1].atualizadoEm),
  );
  console.log(
    "Envelope fechado, eventos homônimos, contato pendente e contato escolhido sem parentesco verificados.",
  );
  const guardia = pessoa("Lia", "lia@example.test", { participa: false });
  const filhas = ["Iara", "Vera"].map((nome) =>
    pessoa(nome, guardia.email, {
      responsavelId: guardia.id,
      semEmailProprio: true,
    }),
  );
  p = await ok(
    await api("familia", { acao: "criar", nome: "Responsável de contato" }),
  );
  evento = p.id;
  p = await ok(
    await agir("editar", {
      pessoas: [guardia, ...filhas, pessoa("Gabi"), pessoa("Caio")],
      regras: [],
    }),
  );
  p = await ok(await agir("confirmar"));
  assert.equal(p.entregas.length, 4);
  const matriz = await situacao();
  assert.ok(
    matriz.every((x) => x.doador !== guardia.id && x.recebedor !== guardia.id),
  );
  assert.ok(
    matriz.every(
      (x) =>
        !filhas.some((f) => f.id === x.doador) ||
        !filhas.some((f) => f.id === x.recebedor),
    ),
  );
  const dez = Array.from({ length: 10 }, (_, i) =>
    pessoa(
      "Pessoa " + i,
      "caixa" + [0, 0, 0, 1, 1, 2, 3, 4, 5, 6][i] + "@example.test",
    ),
  );
  dez[1].responsavelId = dez[2].responsavelId = dez[0].id;
  dez[4].responsavelId = dez[3].id;
  p = await ok(
    await api("familia", { acao: "criar", nome: "Dez pessoas em sete caixas" }),
  );
  evento = p.id;
  p = await ok(
    await agir("editar", {
      pessoas: dez,
      regras: [
        { de: dez[8].id, para: dez[9].id, tipo: "bloquear", mutua: true },
      ],
    }),
  );
  await ok(await agir("confirmar"));
  const dezPares = await situacao();
  assert.equal(dezPares.length, 10);
  assert.equal(new Set(dezPares.map((x) => x.recebedor)).size, 10);
  const caixaDez = await ok(await api("caixa?id=" + evento));
  assert.equal(caixaDez.mensagens.length, 10);
  assert.equal(new Set(caixaDez.mensagens.map((m) => m.email)).size, 7);
  console.log(
    "Dez inscrições em sete endereços e responsável não participante verificados.",
  );
} finally {
  await db.end();
}
