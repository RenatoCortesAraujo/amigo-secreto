import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agruparPorEmail,
  descreverDiagnostico,
  validarCadastroLocal,
} from "../src/app/_lib/regras-texto.ts";

function pessoa(id, email, responsavelId) {
  return { id, nome: id, email, responsavelId, participa: true };
}

test("a revisão reúne destinatários por endereço e aponta contatos pendentes", () => {
  const grupos = agruparPorEmail([
    pessoa("Ana", "ana@example.test"),
    pessoa("Alice", "Ana@example.test"),
    pessoa("Marta", ""),
  ]);
  assert.equal(grupos.length, 2);
  assert.deepEqual(
    grupos.find((g) => !g.pendente)?.participantes.map((p) => p.id),
    ["Ana", "Alice"],
  );
  assert.equal(grupos.find((g) => g.pendente)?.participantes[0].id, "Marta");
});

test("a prévia descreve o conflito do vínculo mesmo com um endereço diferente", () => {
  const pessoas = [
    pessoa("Ana", "ana@example.test"),
    pessoa("Lara", "outra@example.test", "Ana"),
    pessoa("Bia", "ana@example.test", "Ana"),
    pessoa("Eva", "eva@example.test"),
    pessoa("Rui", "rui@example.test"),
  ];
  const r = validarCadastroLocal(pessoas, []);
  assert.equal(r.tipo, "diagnostico");
  assert.match(
    descreverDiagnostico(r.diagnostico, pessoas).detalhe,
    /3 pessoas.*2 destinatários/,
  );
  pessoas.push(pessoa("Ivo", "ivo@example.test"));
  assert.equal(
    validarCadastroLocal(pessoas, []).diagnostico.estado,
    "possivel",
  );
});

test("e-mail compartilhado mantém elegibilidade sem vínculo de responsável", () => {
  const pessoas = ["A", "B"].map((id) => pessoa(id, "familia@example.test"));
  assert.equal(
    validarCadastroLocal(pessoas, []).diagnostico.estado,
    "possivel",
  );
});
