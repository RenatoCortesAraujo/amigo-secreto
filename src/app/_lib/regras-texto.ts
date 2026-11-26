import {
  construirCustos,
  resolver,
  validarSorteio,
} from "../../domain/sorteio/validar-sorteio.mjs";
import type { Diagnostico, Pessoa, Regra } from "./types";

export type ResultadoPreview =
  | { tipo: "diagnostico"; diagnostico: Diagnostico }
  | { tipo: "erro_cadastro"; mensagem: string };

function mapearParticipantes(pessoas: Pessoa[]) {
  return pessoas
    .filter((p) => p.participa)
    .map((p) => {
      const entrada: {
        id: string;
        crianca?: boolean;
        semEmailProprio?: boolean;
        responsavelId?: string;
        nucleoBloqueado?: string;
      } = { id: p.id };

      if (p.crianca) entrada.crianca = true;
      if (p.semEmailProprio) entrada.semEmailProprio = true;
      if (p.responsavelId && p.responsavelId.trim() !== "") {
        entrada.responsavelId = p.responsavelId.trim();
      }
      if (p.nucleoBloqueado && p.nucleoBloqueado.trim() !== "") {
        entrada.nucleoBloqueado = p.nucleoBloqueado.trim();
      }
      return entrada;
    });
}

export function validarCadastroLocal(
  pessoas: Pessoa[],
  regras: Regra[],
): ResultadoPreview {
  const participantes = mapearParticipantes(pessoas);
  const idsParticipantes = new Set(participantes.map((p) => p.id));
  const regrasValidas = regras
    .filter((r) => idsParticipantes.has(r.de) && idsParticipantes.has(r.para))
    .map((r) => ({
      de: r.de,
      para: r.para,
      tipo: r.tipo,
      mutua: Boolean(r.mutua),
    }));

  try {
    const diagnostico = validarSorteio({
      participantes,
      regras: regrasValidas,
    });
    return { tipo: "diagnostico", diagnostico };
  } catch (err) {
    return {
      tipo: "erro_cadastro",
      mensagem:
        err instanceof Error
          ? err.message
          : "Revise os dados dos participantes e das regras.",
    };
  }
}

/** Gera pares válidos exclusivamente no navegador para a demonstração pública isolada. */
export function gerarParesDemoLocal(
  pessoas: Pessoa[],
  regras: Regra[],
): Array<{ de: Pessoa; para: Pessoa }> | null {
  const participantes = mapearParticipantes(pessoas);
  const ids = new Set(participantes.map((p) => p.id));
  const regrasValidas = regras.filter((r) => ids.has(r.de) && ids.has(r.para));
  const diag = validarSorteio({ participantes, regras: regrasValidas });
  if (diag.estado === "impossivel") return null;

  const lista = [...participantes];
  for (let i = lista.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  const custos = construirCustos({ participantes: lista, regras: regrasValidas });
  const n = lista.length;
  const paresIds = resolver(lista, custos, (rede: Array<Array<{ para: number; livre: boolean }>>) => {
    return lista.map((p, i) => {
      const aresta = rede[i].find((a) => !a.livre && a.para >= n && a.para < 2 * n);
      if (!aresta) throw new Error("Par não encontrado");
      return { de: p.id, para: lista[aresta.para - n].id };
    });
  }) as Array<{ de: string; para: string }>;

  const porId = new Map(pessoas.map((p) => [p.id, p]));
  return paresIds
    .map((par) => ({
      de: porId.get(par.de)!,
      para: porId.get(par.para)!,
    }))
    .filter((par) => Boolean(par.de && par.para));
}

export function juntarNomes(nomes: string[]): string {
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return nomes[0];
  if (nomes.length === 2) return `${nomes[0]} e ${nomes[1]}`;
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

export function nomePessoa(pessoas: Pessoa[], id: string): string {
  const encontrada = pessoas.find((p) => p.id === id);
  return encontrada?.nome.trim() || "Participante sem nome";
}

export function descreverRegra(regra: Regra, pessoas: Pessoa[]): string {
  const de = nomePessoa(pessoas, regra.de);
  const para = nomePessoa(pessoas, regra.para);
  if (regra.tipo === "bloquear") {
    return regra.mutua
      ? `${de} e ${para} não podem se tirar.`
      : `${de} não pode tirar ${para}.`;
  }
  return regra.mutua
    ? `Evitar se possível que ${de} e ${para} se tirem.`
    : `Evitar se possível que ${de} tire ${para}.`;
}

export interface ResumoRegrasAutomaticas {
  responsaveis: string[];
  nucleos: string[];
  sobreposicoes: string[];
}

export function parBloqueadoAutomaticamente(a: Pessoa, b: Pessoa): boolean {
  if (!a.participa || !b.participa) return false;
  if (a.id === b.id) return true;
  if (a.id === b.responsavelId || b.id === a.responsavelId) return true;
  if (a.responsavelId && a.responsavelId === b.responsavelId) return true;
  if (
    a.nucleoBloqueado &&
    b.nucleoBloqueado &&
    a.nucleoBloqueado.trim() !== "" &&
    a.nucleoBloqueado.trim() === b.nucleoBloqueado.trim()
  ) {
    return true;
  }
  return false;
}

export function resumirRegrasAutomaticas(
  pessoas: Pessoa[],
  regras: Regra[],
): ResumoRegrasAutomaticas {
  const responsaveis: string[] = [];
  const nucleos: string[] = [];
  const sobreposicoes: string[] = [];

  const porResponsavel = new Map<string, Pessoa[]>();
  for (const p of pessoas) {
    if (!p.participa || !p.responsavelId) continue;
    const lista = porResponsavel.get(p.responsavelId) ?? [];
    lista.push(p);
    porResponsavel.set(p.responsavelId, lista);
  }

  for (const [respId, dependentes] of porResponsavel.entries()) {
    const resp = pessoas.find((p) => p.id === respId);
    const respNome = resp?.nome.trim() || "Responsável";
    const nomesDep = dependentes.map((d) => d.nome.trim() || "Sem nome");

    if (resp?.participa) {
      if (nomesDep.length === 1) {
        responsaveis.push(
          `${respNome} e ${nomesDep[0]} não podem se tirar (vínculo de responsável).`,
        );
      } else {
        responsaveis.push(
          `${respNome} e os dependentes ${juntarNomes(nomesDep)} não podem se tirar entre si (vínculo de responsável).`,
        );
      }
    } else if (nomesDep.length >= 2) {
      responsaveis.push(
        `${juntarNomes(nomesDep)} não podem se tirar entre si (mesmo responsável: ${respNome}, que apenas recebe as mensagens).`,
      );
    } else if (nomesDep.length === 1) {
      responsaveis.push(
        `${nomesDep[0]} tem ${respNome} como responsável apenas para entrega de e-mail.`,
      );
    }
  }

  const porNucleo = new Map<string, Pessoa[]>();
  for (const p of pessoas) {
    const nucleo = p.nucleoBloqueado?.trim();
    if (!p.participa || !nucleo) continue;
    const lista = porNucleo.get(nucleo) ?? [];
    lista.push(p);
    porNucleo.set(nucleo, lista);
  }

  for (const [nucleo, membros] of porNucleo.entries()) {
    if (membros.length >= 2) {
      const nomes = membros.map((m) => m.nome.trim() || "Sem nome");
      nucleos.push(
        `Núcleo "${nucleo}": ${juntarNomes(nomes)} não podem se tirar entre si.`,
      );
    }
  }

  const bloqueiosDiretos = new Set<string>();
  for (const r of regras) {
    if (r.tipo === "bloquear") {
      bloqueiosDiretos.add(`${r.de}->${r.para}`);
      if (r.mutua) bloqueiosDiretos.add(`${r.para}->${r.de}`);
    }
  }

  for (const r of regras) {
    if (r.tipo !== "evitar") continue;
    const a = pessoas.find((p) => p.id === r.de);
    const b = pessoas.find((p) => p.id === r.para);
    if (!a || !b) continue;
    const sentido1Bloqueado =
      parBloqueadoAutomaticamente(a, b) ||
      bloqueiosDiretos.has(`${a.id}->${b.id}`);
    const sentido2Bloqueado =
      r.mutua &&
      (parBloqueadoAutomaticamente(b, a) ||
        bloqueiosDiretos.has(`${b.id}->${a.id}`));
    if (sentido1Bloqueado || sentido2Bloqueado) {
      sobreposicoes.push(
        `A preferência "${descreverRegra(r, pessoas)}" coincide com um bloqueio obrigatório; o bloqueio obrigatório prevalece.`,
      );
    }
  }

  return { responsaveis, nucleos, sobreposicoes };
}

function formamUnicoNucleo(doadores: Pessoa[]): boolean {
  if (doadores.length < 2) return false;
  const ids = new Set(doadores.map((d) => d.id));
  const mesmoNucleo = doadores.every(
    (d) =>
      d.nucleoBloqueado &&
      d.nucleoBloqueado.trim() !== "" &&
      d.nucleoBloqueado.trim() === doadores[0].nucleoBloqueado?.trim(),
  );
  if (mesmoNucleo) return true;

  const respComum = doadores.find((d) => !d.responsavelId)?.id;
  if (
    respComum &&
    doadores.every((d) => d.id === respComum || d.responsavelId === respComum)
  ) {
    return true;
  }

  const respCompartilhado = doadores[0].responsavelId;
  if (
    respCompartilhado &&
    doadores.every((d) => d.responsavelId === respCompartilhado)
  ) {
    return true;
  }

  // Todos bloqueados entre si por vínculo direto
  return doadores.every((a) =>
    doadores.every((b) => a.id === b.id || parBloqueadoAutomaticamente(a, b) || !ids.has(b.id)),
  );
}

export function descreverDiagnostico(
  diagnostico: Diagnostico | null,
  pessoas: Pessoa[],
): {
  titulo: string;
  detalhe: string;
  envolvidos?: string;
  tom: "ok" | "aviso" | "erro";
  causaVinculo?: boolean;
} {
  if (!diagnostico) {
    return {
      titulo: "Aguardando validação",
      detalhe: "Adicione participantes para verificar se o sorteio é possível.",
      tom: "aviso",
    };
  }

  if (diagnostico.estado === "possivel") {
    return {
      titulo: "Sorteio viável",
      detalhe:
        "Todas as regras obrigatórias e preferências podem ser atendidas.",
      tom: "ok",
    };
  }

  if (diagnostico.estado === "revisar_preferencias") {
    const qtd = diagnostico.minimoDeParesIndesejados;
    const plural = qtd === 1 ? "preferência" : "preferências";
    return {
      titulo: "Preferência precisa de aceite",
      detalhe: `As regras obrigatórias cabem, mas pelo menos ${qtd} ${plural} de “evitar se possível” terá de ceder.`,
      tom: "aviso",
    };
  }

  if (diagnostico.motivo === "minimo_de_duas_pessoas") {
    return {
      titulo: "Faltam participantes",
      detalhe:
        "São necessárias pelo menos duas pessoas participantes para realizar o sorteio.",
      tom: "erro",
    };
  }

  const doadoresIds = diagnostico.quemPresenteia ?? [];
  const recebedoresIds = diagnostico.quemPodeReceber ?? [];
  const doadoresPessoas = doadoresIds
    .map((id) => pessoas.find((p) => p.id === id))
    .filter((p): p is Pessoa => Boolean(p));
  const doadores = doadoresIds.map((id) => nomePessoa(pessoas, id));
  const recebedores = recebedoresIds.map((id) => nomePessoa(pessoas, id));
  const qtdDoadores = doadores.length;
  const qtdRecebedores = recebedores.length;
  const ehNucleo = formamUnicoNucleo(doadoresPessoas);
  const faltam = Math.max(1, qtdDoadores - qtdRecebedores);

  const titulo =
    ehNucleo && faltam === 1
      ? "Falta uma pessoa de fora"
      : ehNucleo
        ? `Faltam ${faltam} pessoas de fora`
        : "Conflito nas regras";

  const detalhe = ehNucleo
    ? `Este núcleo tem ${qtdDoadores} pessoas e só ${qtdRecebedores} ${
        qtdRecebedores === 1 ? "destinatário possível" : "destinatários possíveis"
      }.`
    : `${qtdDoadores} ${qtdDoadores === 1 ? "pessoa junta tem" : "pessoas juntas têm"} apenas ${
        qtdRecebedores === 0
          ? "nenhum destinatário possível"
          : qtdRecebedores === 1
            ? "1 destinatário possível"
            : `${qtdRecebedores} destinatários possíveis`
      }.`;

  const envolvidos =
    doadores.length > 0
      ? `Grupo: ${juntarNomes(doadores)}${
          recebedores.length > 0
            ? ` · Destinatários possíveis: ${juntarNomes(recebedores)}`
            : ""
        }`
      : undefined;

  return {
    titulo,
    detalhe,
    envolvidos,
    tom: "erro",
    causaVinculo: ehNucleo,
  };
}

export interface GrupoEmailResumo {
  email: string;
  pendente: boolean;
  participantes: Pessoa[];
  responsaveis: Pessoa[];
}

export function agruparPorEmail(pessoas: Pessoa[]): GrupoEmailResumo[] {
  const mapa = new Map<string, GrupoEmailResumo>();
  for (const p of pessoas) {
    const emailLimpo = p.email.trim();
    const pendente = emailLimpo === "";
    const chave = pendente ? `__pendente__:${p.id}` : emailLimpo.toLowerCase();
    const existente = mapa.get(chave) ?? {
      email: pendente ? "Contato pendente" : emailLimpo,
      pendente,
      participantes: [],
      responsaveis: [],
    };
    if (p.participa) {
      existente.participantes.push(p);
    } else {
      existente.responsaveis.push(p);
    }
    mapa.set(chave, existente);
  }
  return Array.from(mapa.values());
}
