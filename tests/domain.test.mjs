import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validarSorteio,
  construirCustos,
} from "../src/domain/sorteio/validar-sorteio.mjs";
import { gerarSorteio } from "../src/domain/sorteio/gerar.mjs";
test("três pessoas do mesmo núcleo disputam um destinatário externo", () => {
  const participantes = ["Ana", "Bia", "Clara"]
    .map((id) => ({ id, nucleoBloqueado: "Casa" }))
    .concat([{ id: "Dora" }]);
  const regras = [{ de: "Ana", para: "Bia", tipo: "evitar", mutua: true }];
  const resultado = validarSorteio({ participantes, regras });
  assert.deepEqual(resultado.quemPresenteia, ["Ana", "Bia", "Clara"]);
  assert.deepEqual(resultado.quemPodeReceber, ["Dora"]);
});
const pessoas = (...ids) => ids.map((id) => ({ id }));
test("trio precisa de três destinatários", () => {
  const participantes = [
    { id: "Ana" },
    { id: "Bia", responsavelId: "Ana" },
    { id: "Clara", responsavelId: "Ana" },
    ...pessoas("D", "E"),
  ];
  const r = validarSorteio({ participantes });
  assert.deepEqual(r.quemPresenteia, ["Ana", "Bia", "Clara"]);
  assert.deepEqual(r.quemPodeReceber, ["D", "E"]);
  participantes.push({ id: "F" });
  assert.equal(validarSorteio({ participantes }).estado, "possivel");
});
test("preferência inevitável e bloqueio direcional", () => {
  const entrada = {
    participantes: pessoas("A", "B", "C"),
    regras: [
      { de: "A", para: "B", tipo: "bloquear" },
      { de: "B", para: "A", tipo: "evitar" },
    ],
  };
  assert.deepEqual(validarSorteio(entrada), {
    estado: "revisar_preferencias",
    minimoDeParesIndesejados: 1,
  });
  for (let i = 0; i < 30; i++)
    assert.deepEqual(
      Object.fromEntries(gerarSorteio(entrada, 1).map((p) => [p.de, p.para])),
      { A: "C", B: "A", C: "B" },
    );
});
test("contato compartilhado, responsável externo e dez inscrições", () => {
  assert.equal(
    validarSorteio({
      participantes: pessoas("A", "B").map((p) => ({
        ...p,
        email: "mesmo@example.test",
      })),
    }).estado,
    "possivel",
  );
  const participantes = pessoas(..."ABCDEFGHIJ");
  participantes[1].responsavelId = participantes[2].responsavelId = "A";
  participantes[3].responsavelId = participantes[4].responsavelId = "externo";
  const entrada = {
    participantes,
    regras: [{ de: "H", para: "I", mutua: true, tipo: "bloquear" }],
  };
  const custos = construirCustos(entrada);
  for (let i = 0; i < 30; i++) {
    const pares = gerarSorteio(entrada, 0);
    assert.equal(new Set(pares.map((p) => p.para)).size, 10);
    for (const { de, para } of pares)
      assert.equal(
        custos["ABCDEFGHIJ".indexOf(de)]["ABCDEFGHIJ".indexOf(para)],
        0,
      );
  }
});
