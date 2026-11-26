import { validarSorteio } from "../../domain/sorteio/validar-sorteio.mjs";
import type { Diagnostico, Pessoa, Regra } from "./types";

export type ResultadoPreview =
  | { tipo: "diagnostico"; diagnostico: Diagnostico }
  | { tipo: "erro_cadastro"; mensagem: string };

export function validarCadastroLocal(
  pessoas: Pessoa[],
  regras: Regra[],
): ResultadoPreview {
  const participantes = pessoas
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
      parBloqueadoAutomaticamente(a, b) || bloqueiosDiretos.has(`${a.id}->${b.id}`);
    const sentido2Bloqueado =
      r.mutua &&
      (parBloqueadoAutomaticamente(b, a) || bloqueiosDiretos.has(`${b.id}->${a.id}`));
    if (sentido1Bloqueado || sentido2Bloqueado) {
      sobreposicoes.push(
        `A preferência "${descreverRegra(r, pessoas)}" coincide com um bloqueio obrigatório; o bloqueio obrigatório prevalece.`,
      );
    }
  }

  return { responsaveis, nucleos, sobreposicoes };
}

export function descreverDiagnostico(
  diagnostico: Diagnostico | null,
  pessoas: Pessoa[],
): {
  titulo: string;
  detalhe: string;
  tom: "ok" | "aviso" | "erro";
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
      titulo: "Todas as regras podem ser atendidas.",
      detalhe: "O sorteio respeitará todos os bloqueios e todas as preferências.",
      tom: "ok",
    };
  }

  if (diagnostico.estado === "revisar_preferencias") {
    const qtd = diagnostico.minimoDeParesIndesejados;
    const plural = qtd === 1 ? "par marcado" : "pares marcados";
    return {
      titulo: `As regras obrigatórias cabem, mas pelo menos ${qtd} ${plural} para evitar terá de ocorrer.`,
      detalhe:
        "Você pode ajustar as regras ou aceitar esse mínimo antes de confirmar o sorteio.",
      tom: "aviso",
    };
  }

  if (diagnostico.motivo === "minimo_de_duas_pessoas") {
    return {
      titulo: "São necessárias pelo menos duas pessoas participantes.",
      detalhe:
        "Cadastre mais participantes entrando no sorteio para liberar a confirmação.",
      tom: "erro",
    };
  }

  const doadores = (diagnostico.quemPresenteia ?? []).map((id) =>
    nomePessoa(pessoas, id),
  );
  const recebedores = (diagnostico.quemPodeReceber ?? []).map((id) =>
    nomePessoa(pessoas, id),
  );
  const qtdDoadores = doadores.length;
  const qtdRecebedores = recebedores.length;

  const resumoDestinatarios =
    qtdRecebedores === 0
      ? "nenhum destinatário permitido"
      : qtdRecebedores === 1
        ? `apenas 1 destinatário permitido (${recebedores[0]})`
        : `apenas ${qtdRecebedores} destinatários permitidos (${juntarNomes(recebedores)})`;

  return {
    titulo: `Conflito nas regras: ${qtdDoadores} pessoa${qtdDoadores === 1 ? "" : "s"} junta${qtdDoadores === 1 ? "" : "s"} ${qtdDoadores === 1 ? "tem" : "têm"} ${resumoDestinatarios}.`,
    detalhe:
      doadores.length > 0
        ? `Envolvidos: ${juntarNomes(doadores)}. Ajuste os bloqueios adicionais, vínculos ou adicione mais participantes e tente novamente.`
        : "Ajuste os bloqueios ou adicione mais participantes para tornar o sorteio possível.",
    tom: "erro",
  };
}

export interface GrupoEmailResumo {
  email: string;
  participantes: Pessoa[];
  responsaveis: Pessoa[];
}

export function agruparPorEmail(pessoas: Pessoa[]): GrupoEmailResumo[] {
  const mapa = new Map<string, GrupoEmailResumo>();
  for (const p of pessoas) {
    const chave = p.email.trim().toLowerCase() || "(sem e-mail)";
    const existente = mapa.get(chave) ?? {
      email: p.email.trim() || "(sem e-mail)",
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
