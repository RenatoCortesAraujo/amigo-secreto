import { randomInt } from "node:crypto";
import { construirCustos, resolver } from "./validar-sorteio.mjs";

export function gerarSorteio({ participantes, regras }, minimo) {
  const lista = [...participantes];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  const custos = construirCustos({ participantes: lista, regras });
  const n = lista.length;
  const pares = resolver(lista, custos, (rede, custo) => {
    if (custo !== minimo) throw Error("Custo divergente");
    return lista.map((p, i) => {
      const j =
        rede[i].find((a) => !a.livre && a.para >= n && a.para < 2 * n)?.para -
        n;
      if (custos[i][j] == null) throw Error("Par inválido");
      return { de: p.id, para: lista[j].id };
    });
  });
  if (!Array.isArray(pares) || new Set(pares.map((p) => p.para)).size !== n)
    throw Error("Sorteio incompleto");
  return pares;
}
