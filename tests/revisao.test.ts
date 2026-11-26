import { expect, test } from "vitest";
import {
  agruparPorEmail,
  descreverDiagnostico,
  validarCadastroLocal,
} from "../src/app/_lib/regras-texto";
import type { Pessoa } from "../src/app/_lib/types";

function pessoa(id: string, email: string, responsavelId?: string): Pessoa {
  return { id, nome: id, email, responsavelId, participa: true };
}

test("a revisão reúne destinatários por endereço e aponta contatos pendentes", () => {
  const grupos = agruparPorEmail([
    pessoa("Ana", "ana@example.test"),
    pessoa("Alice", "Ana@example.test"),
    pessoa("Marta", ""),
  ]);
  expect(grupos).toHaveLength(2);
  expect(grupos.find(g => !g.pendente)?.participantes.map(p => p.id)).toEqual(["Ana","Alice"]);
  expect(grupos.find(g => g.pendente)?.participantes[0].id).toBe("Marta");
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
  if (r.tipo !== "diagnostico") throw Error("Diagnóstico ausente");
  expect(descreverDiagnostico(r.diagnostico, pessoas).detalhe).toMatch(/3 pessoas.*2 destinatários/);
  pessoas.push(pessoa("Ivo", "ivo@example.test"));
  expect(validarCadastroLocal(pessoas, [])).toMatchObject({diagnostico:{estado:"possivel"}});
});

test("e-mail compartilhado mantém elegibilidade sem vínculo de responsável", () => {
  const pessoas = ["A", "B"].map(id => pessoa(id,"familia@example.test"));
  expect(validarCadastroLocal(pessoas, [])).toMatchObject({diagnostico:{estado:"possivel"}});
});
