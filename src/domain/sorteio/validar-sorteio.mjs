/** Validação local e determinística. Nenhum resultado individual sai do módulo. */
export function construirCustos({ participantes, regras = [] }) {
  if (!Array.isArray(participantes) || !Array.isArray(regras)) {
    throw new TypeError(
      "Informe uma lista de participantes e uma lista de regras.",
    );
  }
  const indice = new Map();
  const idValido = (id) =>
    typeof id === "string" && id.trim() !== "" && id.trim() === id;
  for (const [i, pessoa] of participantes.entries()) {
    if (!pessoa || !idValido(pessoa.id) || indice.has(pessoa.id)) {
      throw new TypeError(
        "Use identificadores únicos e preenchidos para os participantes.",
      );
    }
    indice.set(pessoa.id, i);
    for (const campo of ["crianca", "semEmailProprio"]) {
      if (pessoa[campo] !== undefined && typeof pessoa[campo] !== "boolean") {
        throw new TypeError(`Informe verdadeiro ou falso em ${campo}.`);
      }
    }
    if (
      pessoa.crianca ||
      pessoa.semEmailProprio ||
      pessoa.responsavelId != null
    ) {
      if (
        !idValido(pessoa.responsavelId) ||
        pessoa.responsavelId === pessoa.id
      ) {
        throw new TypeError(`Indique o responsável por ${pessoa.id}.`);
      }
    }
    if (pessoa.nucleoBloqueado != null && !idValido(pessoa.nucleoBloqueado)) {
      throw new TypeError(
        "Informe um identificador válido para o núcleo bloqueado.",
      );
    }
  }

  // null representa um par proibido. Os demais custam 0 ou 1 preferência.
  const custos = participantes.map((a) =>
    participantes.map((b) => {
      const dependentesDoMesmoResponsavel =
        a.responsavelId != null && a.responsavelId === b.responsavelId;
      const mesmoNucleo =
        a.nucleoBloqueado != null && a.nucleoBloqueado === b.nucleoBloqueado;
      if (
        a.id === b.id ||
        a.id === b.responsavelId ||
        b.id === a.responsavelId ||
        dependentesDoMesmoResponsavel ||
        mesmoNucleo
      )
        return null;
      return 0;
    }),
  );
  function aplicarRegra(de, para, tipo) {
    if (custos[de][para] === null) return;
    custos[de][para] = tipo === "bloquear" ? null : 1;
  }
  for (const regra of regras) {
    if (
      !regra ||
      !indice.has(regra.de) ||
      !indice.has(regra.para) ||
      !["bloquear", "evitar"].includes(regra.tipo) ||
      (regra.mutua !== undefined && typeof regra.mutua !== "boolean")
    ) {
      throw new TypeError(
        "Revise os participantes, o tipo e o sentido da regra.",
      );
    }
    const de = indice.get(regra.de);
    const para = indice.get(regra.para);
    aplicarRegra(de, para, regra.tipo);
    if (regra.mutua) aplicarRegra(para, de, regra.tipo);
  }
  return custos;
}

export function validarSorteio(entrada) {
  return resolver(entrada.participantes, construirCustos(entrada));
}

export function resolver(participantes, custos, concluir) {
  const n = participantes.length;
  if (n < 2) return { estado: "impossivel", motivo: "minimo_de_duas_pessoas" };

  // Rede bipartida: cada doador e cada destinatário têm capacidade unitária.
  const origem = 2 * n;
  const destino = origem + 1;
  const rede = Array.from({ length: destino + 1 }, () => []);
  function ligar(de, para, custo) {
    const ida = { para, custo, livre: true, inversa: rede[para].length };
    const volta = {
      para: de,
      custo: -custo,
      livre: false,
      inversa: rede[de].length,
    };
    rede[de].push(ida);
    rede[para].push(volta);
  }
  for (let i = 0; i < n; i++) {
    ligar(origem, i, 0);
    ligar(n + i, destino, 0);
    for (let j = 0; j < n; j++) {
      if (custos[i][j] !== null) ligar(i, n + j, custos[i][j]);
    }
  }
  let minimo = 0;
  for (let alocados = 0; alocados < n; alocados++) {
    const { distancia, anterior } = menorCaminhoResidual(rede, origem);
    if (distancia[destino] === Infinity) {
      // O conjunto alcançável comprova que faltam destinatários distintos.
      const idsAlcancaveis = (deslocamento) =>
        participantes
          .filter((_, i) => distancia[deslocamento + i] !== Infinity)
          .map((pessoa) => pessoa.id);
      return {
        estado: "impossivel",
        motivo: "destinatarios_insuficientes",
        quemPresenteia: idsAlcancaveis(0),
        quemPodeReceber: idsAlcancaveis(n),
      };
    }
    minimo += distancia[destino];
    for (let atual = destino; atual !== origem;) {
      const { de, posicao } = anterior[atual];
      const aresta = rede[de][posicao];
      aresta.livre = false;
      rede[atual][aresta.inversa].livre = true;
      atual = de;
    }
  }
  if (concluir) return concluir(rede, minimo);
  return {
    estado: minimo === 0 ? "possivel" : "revisar_preferencias",
    minimoDeParesIndesejados: minimo,
  };
}

// Arestas reversas permitem desfazer escolhas anteriores. Seu custo negativo
// recupera a penalidade de uma preferência quando aquele par deixa de ser usado.
function menorCaminhoResidual(rede, origem) {
  const distancia = Array(rede.length).fill(Infinity);
  const anterior = Array(rede.length);
  const naFila = Array(rede.length).fill(false);
  const fila = [origem];
  distancia[origem] = 0;
  naFila[origem] = true;
  for (let k = 0; k < fila.length; k++) {
    const de = fila[k];
    naFila[de] = false;
    for (const [posicao, aresta] of rede[de].entries()) {
      if (!aresta.livre) continue;
      const nova = distancia[de] + aresta.custo;
      if (nova >= distancia[aresta.para]) continue;
      distancia[aresta.para] = nova;
      anterior[aresta.para] = { de, posicao };
      if (!naFila[aresta.para]) {
        fila.push(aresta.para);
        naFila[aresta.para] = true;
      }
    }
  }
  return { distancia, anterior };
}
