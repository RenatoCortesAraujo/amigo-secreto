"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { emailValido, gerarUuid, type Pessoa, type Regra } from "../_lib/types";
import {
  descreverDiagnostico,
  parBloqueadoAutomaticamente,
  validarCadastroLocal,
} from "../_lib/regras-texto";
import { conterFocoDialogo, useBloquearRolagemDialogo } from "../_lib/dialogo";

interface CadastroPessoasProps {
  pessoas: Pessoa[];
  regras: Regra[];
  onChange: (novasPessoas: Pessoa[]) => void;
}

type ModoEntrega = "proprio" | "existente" | "dependente";

export default function CadastroPessoas({
  pessoas,
  regras,
  onChange,
}: CadastroPessoasProps) {
  const [dialogoAberto, setDialogoAberto] = useState(false);
  useBloquearRolagemDialogo(dialogoAberto);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const [nome, setNome] = useState("");
  const [participa, setParticipa] = useState(true);
  const [modoEntrega, setModoEntrega] = useState<ModoEntrega>("proprio");
  const [email, setEmail] = useState("");
  const [contatoId, setContatoId] = useState("");
  const [responsavelId, setResponsavelId] = useState("");
  const [usarEmailResponsavel, setUsarEmailResponsavel] = useState(true);
  const [crianca, setCrianca] = useState(false);
  const [semEmailProprio, setSemEmailProprio] = useState(true);
  const [nucleoBloqueado, setNucleoBloqueado] = useState("");

  // Criação de responsável inline
  const [criandoResponsavel, setCriandoResponsavel] = useState(false);
  const [novoRespNome, setNovoRespNome] = useState("");
  const [novoRespEmail, setNovoRespEmail] = useState("");
  const [novoRespParticipa, setNovoRespParticipa] = useState(true);

  const [erroForm, setErroForm] = useState<string | null>(null);

  const gatilhoAdicionarRef = useRef<HTMLButtonElement | null>(null);
  const ultimoAcionadorRef = useRef<HTMLElement | null>(null);
  const inputNomeRef = useRef<HTMLInputElement | null>(null);
  const inputNovoRespRef = useRef<HTMLInputElement | null>(null);

  const possiveisResponsaveis = pessoas.filter(
    (p) => !p.responsavelId && p.id !== editandoId,
  );
  const nucleosExistentes = Array.from(
    new Set(
      pessoas
        .map((p) => p.nucleoBloqueado?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  );

  // Pessoas com endereço cadastrado para compartilhamento sem criar vínculo familiar
  const contatosExistentes = pessoas.filter(
    (p) => p.id !== editandoId && p.email.trim() !== "",
  );

  useEffect(() => {
    if (dialogoAberto) {
      setTimeout(() => {
        inputNomeRef.current?.focus();
      }, 20);
    }
  }, [dialogoAberto]);

  function resetarCampos() {
    setEditandoId(null);
    setNome("");
    setParticipa(true);
    setModoEntrega("proprio");
    setEmail("");
    setContatoId("");
    setResponsavelId("");
    setUsarEmailResponsavel(true);
    setCrianca(false);
    setSemEmailProprio(true);
    setNucleoBloqueado("");
    setCriandoResponsavel(false);
    setNovoRespNome("");
    setNovoRespEmail("");
    setNovoRespParticipa(true);
    setErroForm(null);
  }

  function abrirNovoCadastro(acionador?: HTMLElement | null) {
    ultimoAcionadorRef.current = acionador ?? gatilhoAdicionarRef.current;
    resetarCampos();
    setDialogoAberto(true);
  }

  function abrirEdicao(pessoa: Pessoa, acionador: HTMLElement) {
    ultimoAcionadorRef.current = acionador;
    setEditandoId(pessoa.id);
    setNome(pessoa.nome);
    setParticipa(pessoa.participa);
    setEmail(pessoa.email);
    setContatoId(pessoa.contatoId ?? "");
    setNucleoBloqueado(pessoa.nucleoBloqueado ?? "");
    setCriandoResponsavel(false);
    setNovoRespNome("");
    setNovoRespEmail("");
    setNovoRespParticipa(true);
    setErroForm(null);

    if (pessoa.responsavelId) {
      const resp = pessoas.find((r) => r.id === pessoa.responsavelId);
      setModoEntrega("dependente");
      setResponsavelId(pessoa.responsavelId);
      setCrianca(Boolean(pessoa.crianca));
      setSemEmailProprio(Boolean(pessoa.semEmailProprio));
      const mesmoEmail =
        !pessoa.email.trim() ||
        (resp &&
          pessoa.email.trim().toLowerCase() ===
            resp.email.trim().toLowerCase());
      setUsarEmailResponsavel(Boolean(mesmoEmail));
    } else {
      setModoEntrega(pessoa.contatoId ? "existente" : "proprio");
      setResponsavelId("");
      setUsarEmailResponsavel(true);
      setCrianca(false);
      setSemEmailProprio(false);
    }

    setDialogoAberto(true);
  }

  function fecharDialogo() {
    setDialogoAberto(false);
    resetarCampos();
    const alvo = ultimoAcionadorRef.current ?? gatilhoAdicionarRef.current;
    setTimeout(() => {
      alvo?.focus();
    }, 20);
  }

  function handleTrocarModoEntrega(novoModo: ModoEntrega) {
    setModoEntrega(novoModo);
    setErroForm(null);
    if (novoModo === "dependente") {
      setSemEmailProprio(true);
      setUsarEmailResponsavel(true);
      if (possiveisResponsaveis.length > 0 && !responsavelId) {
        const primeiro = possiveisResponsaveis[0];
        setResponsavelId(primeiro.id);
        setEmail(primeiro.email);
      } else if (possiveisResponsaveis.length === 0) {
        setCriandoResponsavel(true);
        setTimeout(() => inputNovoRespRef.current?.focus(), 20);
      }
    } else {
      setResponsavelId("");
      setCrianca(false);
      setSemEmailProprio(false);
      setCriandoResponsavel(false);
      setContatoId("");
      if (novoModo === "existente" && contatosExistentes.length > 0) {
        const contato =
          contatosExistentes.find((c) => c.email === email) ??
          contatosExistentes[0];
        setContatoId(contato.id);
        setEmail(contato.email);
      }
    }
  }

  function criarResponsavelInline(listaAtual: Pessoa[]): {
    novaLista: Pessoa[];
    novoId: string;
    novoEmail: string;
  } | null {
    const respNome = novoRespNome.trim();
    const respEmail = novoRespEmail.trim().toLowerCase();
    if (!respNome) {
      setErroForm("Informe o nome do responsável.");
      inputNovoRespRef.current?.focus();
      return null;
    }
    if (respEmail !== "" && !emailValido(respEmail)) {
      setErroForm(
        "Informe um e-mail válido para o responsável ou deixe em branco.",
      );
      return null;
    }
    const novoId = gerarUuid();
    const novoResp: Pessoa = {
      id: novoId,
      nome: respNome,
      email: respEmail,
      participa: novoRespParticipa,
    };
    return {
      novaLista: [...listaAtual, novoResp],
      novoId,
      novoEmail: respEmail,
    };
  }

  function handleConfirmarResponsavelInline() {
    setErroForm(null);
    const criado = criarResponsavelInline(pessoas);
    if (!criado) return;
    onChange(criado.novaLista);
    setResponsavelId(criado.novoId);
    if (usarEmailResponsavel) {
      setEmail(criado.novoEmail);
    }
    setCriandoResponsavel(false);
    setNovoRespNome("");
    setNovoRespEmail("");
    setNovoRespParticipa(true);
  }

  function handleSalvarPessoa(e: React.FormEvent) {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    const nucleoLimpo = nucleoBloqueado.trim();

    if (!nomeLimpo) {
      setErroForm("Informe o nome da pessoa.");
      inputNomeRef.current?.focus();
      return;
    }

    let listaBase = [...pessoas];
    let respIdFinal = responsavelId;
    let respEmailFinal =
      listaBase.find((p) => p.id === respIdFinal)?.email.trim() ?? "";

    if (participa && modoEntrega === "dependente") {
      if (criandoResponsavel && novoRespNome.trim()) {
        const criado = criarResponsavelInline(listaBase);
        if (!criado) return;
        listaBase = criado.novaLista;
        respIdFinal = criado.novoId;
        respEmailFinal = criado.novoEmail;
      }

      if (!respIdFinal) {
        setErroForm(
          "Selecione um responsável existente ou crie um responsável inline.",
        );
        return;
      }
      if (editandoId && respIdFinal === editandoId) {
        setErroForm("Uma pessoa não pode ser responsável por si mesma.");
        return;
      }
    }

    let emailFinal = email.trim().toLowerCase();
    if (participa && modoEntrega === "dependente" && usarEmailResponsavel) {
      emailFinal = respEmailFinal.toLowerCase();
    }

    if (emailFinal !== "" && !emailValido(emailFinal)) {
      setErroForm(
        "Informe um endereço de e-mail válido ou deixe em branco como contato pendente.",
      );
      return;
    }

    const novaPessoa: Pessoa = {
      id: editandoId ?? gerarUuid(),
      nome: nomeLimpo,
      email: emailFinal,
      participa,
    };

    if (participa && modoEntrega === "dependente") {
      novaPessoa.responsavelId = respIdFinal;
      if (usarEmailResponsavel) novaPessoa.contatoId = respIdFinal;
      if (crianca) novaPessoa.crianca = true;
      if (semEmailProprio) novaPessoa.semEmailProprio = true;
    }
    if (participa && modoEntrega === "existente" && contatoId) {
      novaPessoa.contatoId = contatoId;
    }

    if (nucleoLimpo && participa) {
      novaPessoa.nucleoBloqueado = nucleoLimpo;
    }

    if (editandoId) {
      if (
        novaPessoa.responsavelId &&
        listaBase.some((p) => p.responsavelId === editandoId)
      ) {
        setErroForm(
          "Esta pessoa tem dependentes vinculados. Desvincule os dependentes antes de torná-la dependente.",
        );
        return;
      }
      onChange(listaBase.map((p) => (p.id === editandoId ? novaPessoa : p)));
    } else {
      onChange([...listaBase, novaPessoa]);
    }

    fecharDialogo();
  }

  function handleRemover(id: string) {
    if (pessoas.some((p) => p.responsavelId === id)) {
      setErroForm(
        "Altere ou remova os dependentes vinculados antes de remover o responsável.",
      );
      return;
    }
    onChange(pessoas.filter((p) => p.id !== id));
    if (editandoId === id) {
      fecharDialogo();
    }
  }

  // Agrupamento visual: raízes (responsáveis e adultos independentes) + dependentes abaixo
  const idsExistentes = new Set(pessoas.map((p) => p.id));
  const dependentesPorResp = new Map<string, Pessoa[]>();
  const raizes: Pessoa[] = [];

  for (const p of pessoas) {
    if (p.responsavelId && idsExistentes.has(p.responsavelId)) {
      const lista = dependentesPorResp.get(p.responsavelId) ?? [];
      lista.push(p);
      dependentesPorResp.set(p.responsavelId, lista);
    } else {
      raizes.push(p);
    }
  }
  raizes.sort(
    (a, b) =>
      Number(dependentesPorResp.has(b.id)) -
      Number(dependentesPorResp.has(a.id)),
  );

  function descreverSubtituloPessoa(
    pessoa: Pessoa,
    temDependentes: boolean,
  ): string {
    if (!pessoa.participa) {
      return pessoa.email.trim()
        ? `Responsável · Fora do sorteio · ${pessoa.email}`
        : "Responsável · Fora do sorteio · Contato pendente";
    }
    if (temDependentes) {
      return pessoa.email.trim()
        ? `Responsável · ${pessoa.email}`
        : "Responsável · Contato pendente";
    }
    return pessoa.email.trim() ? pessoa.email : "Contato pendente";
  }

  function descreverSubtituloDependente(dep: Pessoa, resp: Pessoa): string {
    const depEmail = dep.email.trim().toLowerCase();
    const respEmail = resp.email.trim().toLowerCase();
    if (respEmail && depEmail === respEmail) {
      return `Recebe pelo e-mail de ${resp.nome}`;
    }
    if (!depEmail) {
      return `Contato pendente · Dependente de ${resp.nome}`;
    }
    return `${dep.email} · Dependente de ${resp.nome}`;
  }

  // A prévia usa apenas bloqueios e viabilidade; nunca calcula os pares sorteados.
  const pessoaPrevia: Pessoa = {
    id: editandoId ?? "previa-pessoa",
    nome: nome.trim() || "Esta pessoa",
    email,
    participa,
    ...(participa && modoEntrega === "dependente"
      ? {
          responsavelId: criandoResponsavel
            ? "previa-responsavel"
            : responsavelId,
          crianca,
          semEmailProprio,
        }
      : {}),
    ...(participa && nucleoBloqueado.trim()
      ? { nucleoBloqueado: nucleoBloqueado.trim() }
      : {}),
  };
  const listaPrevia = editandoId
    ? pessoas.map((p) => (p.id === editandoId ? pessoaPrevia : p))
    : [...pessoas, pessoaPrevia];
  if (participa && modoEntrega === "dependente" && criandoResponsavel) {
    listaPrevia.push({
      id: "previa-responsavel",
      nome: novoRespNome.trim() || "Novo responsável",
      email: novoRespEmail,
      participa: novoRespParticipa,
    });
  }
  function bloqueiosDaLista(lista: Pessoa[]) {
    const pares = new Map<string, string>();
    lista.forEach((a, i) =>
      lista.slice(i + 1).forEach((b) => {
        if (parBloqueadoAutomaticamente(a, b)) {
          pares.set(
            [a.id, b.id].sort().join(":"),
            `${a.nome} e ${b.nome} não podem se tirar.`,
          );
        }
      }),
    );
    return pares;
  }
  const bloqueiosAntes = bloqueiosDaLista(pessoas);
  const bloqueiosDepois = bloqueiosDaLista(listaPrevia);
  const novosBloqueios = [...bloqueiosDepois].filter(
    ([id]) => !bloqueiosAntes.has(id),
  );
  const bloqueiosRemovidos = [...bloqueiosAntes].filter(
    ([id]) => !bloqueiosDepois.has(id),
  );
  const previa = validarCadastroLocal(listaPrevia, regras);

  return (
    <section aria-labelledby="titulo-participantes" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="titulo-participantes"
          className="font-serif text-2xl text-[#8B2635] sm:text-3xl"
        >
          Participantes
        </h2>

        <button
          ref={gatilhoAdicionarRef}
          type="button"
          onClick={(e) => abrirNovoCadastro(e.currentTarget)}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#8B2635] px-5 py-2.5 text-sm font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A]"
        >
          <span aria-hidden="true">+</span>
          <span>Adicionar pessoa</span>
        </button>
      </div>

      {erroForm && !dialogoAberto && (
        <div
          role="alert"
          className="rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-3 text-sm text-[#8B2635]"
        >
          {erroForm}
        </div>
      )}

      {pessoas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C6A15B] bg-[#FFFDF9] p-8 text-center">
          <p className="font-serif text-xl text-[#173F35]">
            Nenhuma pessoa cadastrada ainda
          </p>
          <p className="mt-1.5 text-sm text-[#525B55]">
            Clique em <strong>Adicionar pessoa</strong> para incluir adultos,
            crianças ou um responsável pelos e-mails.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E3D8C6] border-y border-[#E3D8C6]">
          {raizes.map((pessoa) => {
            const dependentes = dependentesPorResp.get(pessoa.id) ?? [];
            const temDependentes = dependentes.length > 0;
            const pendente = pessoa.email.trim() === "";

            return (
              <li key={pessoa.id} id={`pessoa-${pessoa.id}`} className="py-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#8B2635]/35 bg-[#FFFDF9] text-[#8B2635]"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <circle cx="12" cy="8" r="4" />
                        <path d="M5 20a7 7 0 0 1 14 0" />
                      </svg>
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#1E2420]">
                          {pessoa.nome}
                        </span>
                        {!pessoa.participa && (
                          <span className="rounded-full border border-[#D7CBB8] bg-[#F7EFE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#525B55]">
                            Fora do sorteio
                          </span>
                        )}
                        {pendente && (
                          <span className="rounded-full border border-[#C6A15B]/60 bg-[#FDF3DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B4A10]">
                            Contato pendente
                          </span>
                        )}
                        {pessoa.nucleoBloqueado && (
                          <span className="rounded-full border border-[#173F35]/20 bg-[#EBF5EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#173F35]">
                            Núcleo: {pessoa.nucleoBloqueado}
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 break-all text-xs text-[#525B55]">
                        {descreverSubtituloPessoa(pessoa, temDependentes)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => abrirEdicao(pessoa, e.currentTarget)}
                      className="min-h-[34px] cursor-pointer rounded-lg border border-[#D7CBB8] bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemover(pessoa.id)}
                      className="min-h-[34px] cursor-pointer rounded-lg border border-[#8B2635]/25 bg-[#FCECEE] px-3 py-1 text-xs font-semibold text-[#8B2635] transition hover:bg-[#f8dce0]"
                    >
                      Remover
                    </button>
                  </div>
                </div>

                {/* Dependentes agrupados sob o responsável */}
                {temDependentes && (
                  <ul className="mt-3 ml-4 space-y-2 border-l border-[#D7CBB8] pl-5 sm:ml-6 sm:pl-6">
                    {dependentes.map((dep) => {
                      const depPendente = dep.email.trim() === "";
                      return (
                        <li
                          key={dep.id}
                          id={`pessoa-${dep.id}`}
                          className="relative flex flex-wrap items-start justify-between gap-3 py-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute -left-5 top-5 h-px w-4 bg-[#D7CBB8] sm:-left-6 sm:w-5"
                          />

                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span
                              aria-hidden="true"
                              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#8B2635]/35 bg-[#FFFDF9] text-[#8B2635]"
                            >
                              <svg
                                className="h-3.5 w-3.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              >
                                <circle cx="12" cy="8" r="4" />
                                <path d="M5 20a7 7 0 0 1 14 0" />
                              </svg>
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#1E2420]">
                                  {dep.nome}
                                </span>
                                {dep.crianca && (
                                  <span className="rounded-full border border-[#D7CBB8] bg-[#FFFDF9] px-2 py-0.5 text-[11px] font-medium text-[#525B55]">
                                    Criança
                                  </span>
                                )}
                                {depPendente && (
                                  <span className="rounded-full border border-[#C6A15B]/60 bg-[#FDF3DF] px-2 py-0.5 text-[11px] font-semibold text-[#6B4A10]">
                                    Contato pendente
                                  </span>
                                )}
                                {dep.nucleoBloqueado && (
                                  <span className="rounded-full border border-[#173F35]/20 bg-[#EBF5EE] px-2 py-0.5 text-[11px] font-semibold text-[#173F35]">
                                    Núcleo: {dep.nucleoBloqueado}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#525B55]">
                                {descreverSubtituloDependente(dep, pessoa)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => abrirEdicao(dep, e.currentTarget)}
                              className="min-h-[34px] cursor-pointer rounded-lg border border-[#D7CBB8] bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2]"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemover(dep.id)}
                              className="min-h-[34px] cursor-pointer rounded-lg border border-[#8B2635]/25 bg-[#FCECEE] px-3 py-1 text-xs font-semibold text-[#8B2635] transition hover:bg-[#f8dce0]"
                            >
                              Remover
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Diálogo acessível para adicionar/editar pessoa */}
      {dialogoAberto &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-pessoa-dialog"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
            onKeyDown={(e) => {
              conterFocoDialogo(e);
              if (e.key === "Escape") {
                e.preventDefault();
                fecharDialogo();
              }
            }}
          >
            <div className="animate-pop-in max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-xl sm:p-6">
              <div className="flex items-start justify-between gap-3 border-b border-[#E3D8C6] pb-3.5">
                <div>
                  <h3
                    id="titulo-pessoa-dialog"
                    className="font-serif text-2xl text-[#8B2635]"
                  >
                    {editandoId ? "Editar pessoa" : "Adicionar pessoa"}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#525B55]">
                    Comece pelo nome e defina quem recebe o resultado por
                    e-mail.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fecharDialogo}
                  aria-label="Fechar janela"
                  className="min-h-[34px] cursor-pointer rounded-lg border border-[#E3D8C6] px-2.5 py-1 text-xs font-semibold text-[#525B55] hover:bg-[#F7EFE2]"
                >
                  Fechar
                </button>
              </div>

              {erroForm && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-2.5 text-sm text-[#8B2635]"
                >
                  {erroForm}
                </div>
              )}

              <form onSubmit={handleSalvarPessoa} className="mt-4 space-y-5">
                {/* 1. Nome */}
                <div>
                  <label
                    htmlFor="pessoa-nome"
                    className="block text-sm font-semibold text-[#1E2420]"
                  >
                    Nome de exibição
                  </label>
                  <input
                    ref={inputNomeRef}
                    id="pessoa-nome"
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: Ana, Bia ou Suellem"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                  />
                </div>

                {/* 2. Participa do sorteio */}
                <div className="rounded-xl border border-[#E3D8C6] bg-[#FFF8EE] p-3.5">
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#1E2420]">
                    <input
                      type="checkbox"
                      checked={participa}
                      onChange={(e) => {
                        setParticipa(e.target.checked);
                        if (!e.target.checked) {
                          setModoEntrega("proprio");
                          setResponsavelId("");
                        }
                      }}
                      className="mt-0.5 h-4 w-4 accent-[#173F35]"
                    />
                    <span>
                      <strong className="font-semibold">
                        Participa do sorteio
                      </strong>
                      <span className="mt-0.5 block text-xs text-[#525B55]">
                        Desmarque apenas se esta pessoa for responsável que só
                        recebe os resultados de dependentes (fora da contagem).
                      </span>
                    </span>
                  </label>
                </div>

                {/* 3. Quem recebe o resultado? */}
                {participa ? (
                  <fieldset className="space-y-3">
                    <legend className="text-sm font-semibold text-[#1E2420]">
                      Quem recebe o resultado?
                    </legend>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => handleTrocarModoEntrega("proprio")}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                          modoEntrega === "proprio"
                            ? "border-[#173F35] bg-[#EBF5EE] font-semibold text-[#173F35]"
                            : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55] hover:bg-[#F7EFE2]"
                        }`}
                      >
                        <div className="text-sm">Contato próprio</div>
                        <div className="mt-0.5 font-normal opacity-85">
                          Usa o próprio e-mail (ou pendente)
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTrocarModoEntrega("existente")}
                        disabled={contatosExistentes.length === 0}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          modoEntrega === "existente"
                            ? "border-[#173F35] bg-[#EBF5EE] font-semibold text-[#173F35]"
                            : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55] hover:bg-[#F7EFE2]"
                        }`}
                      >
                        <div className="text-sm">Contato existente</div>
                        <div className="mt-0.5 font-normal opacity-85">
                          Mesma caixa, sem parentesco
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTrocarModoEntrega("dependente")}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                          modoEntrega === "dependente"
                            ? "border-[#173F35] bg-[#EBF5EE] font-semibold text-[#173F35]"
                            : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55] hover:bg-[#F7EFE2]"
                        }`}
                      >
                        <div className="text-sm">Responsável</div>
                        <div className="mt-0.5 font-normal opacity-85">
                          Criança ou dependente
                        </div>
                      </button>
                    </div>

                    {modoEntrega === "proprio" && (
                      <div>
                        <label
                          htmlFor="pessoa-email"
                          className="block text-sm font-medium text-[#1E2420]"
                        >
                          E-mail para envio do resultado
                        </label>
                        <input
                          id="pessoa-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nome@exemplo.com (opcional no rascunho)"
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                        />
                        <p className="mt-1 text-xs text-[#525B55]">
                          Você pode salvar sem e-mail (contato pendente) e
                          completar antes de confirmar o sorteio.
                        </p>
                      </div>
                    )}

                    {modoEntrega === "existente" && (
                      <div>
                        <label
                          htmlFor="pessoa-contato-existente"
                          className="block text-sm font-medium text-[#1E2420]"
                        >
                          Selecione um contato já cadastrado
                        </label>
                        <select
                          id="pessoa-contato-existente"
                          value={contatoId}
                          onChange={(e) => {
                            setContatoId(e.target.value);
                            setEmail(
                              contatosExistentes.find(
                                (c) => c.id === e.target.value,
                              )?.email ?? "",
                            );
                          }}
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                        >
                          <option value="">Selecione um e-mail...</option>
                          {contatosExistentes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome} — {c.email}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-xs text-[#525B55]">
                          Compartilhar endereço não cria bloqueio automático
                          entre adultos independentes.
                        </p>
                      </div>
                    )}

                    {modoEntrega === "dependente" && (
                      <div className="space-y-4 rounded-xl border border-[#E3D8C6] bg-[#FFF8EE] p-4">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="pessoa-responsavel"
                              className="block text-sm font-semibold text-[#1E2420]"
                            >
                              Responsável
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setCriandoResponsavel((v) => !v);
                                setErroForm(null);
                                setTimeout(() => {
                                  inputNovoRespRef.current?.focus();
                                }, 20);
                              }}
                              className="cursor-pointer text-xs font-semibold text-[#8B2635] underline hover:text-[#701D2A]"
                            >
                              {criandoResponsavel
                                ? "Selecionar responsável existente"
                                : "+ Criar responsável agora"}
                            </button>
                          </div>

                          {!criandoResponsavel && (
                            <>
                              {possiveisResponsaveis.length === 0 ? (
                                <p className="mt-2 text-xs text-[#6B4A10]">
                                  Nenhum adulto cadastrado ainda. Clique em{" "}
                                  <strong>+ Criar responsável agora</strong>{" "}
                                  para incluir o responsável aqui mesmo.
                                </p>
                              ) : (
                                <select
                                  id="pessoa-responsavel"
                                  value={responsavelId}
                                  onChange={(e) => {
                                    const id = e.target.value;
                                    setResponsavelId(id);
                                    const r = pessoas.find((x) => x.id === id);
                                    if (r && usarEmailResponsavel) {
                                      setEmail(r.email);
                                    }
                                  }}
                                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-white px-3.5 py-2 text-sm text-[#1E2420]"
                                >
                                  <option value="">
                                    Selecione o responsável...
                                  </option>
                                  {possiveisResponsaveis.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.nome} (
                                      {r.participa ? "participa" : "só recebe"})
                                    </option>
                                  ))}
                                </select>
                              )}
                            </>
                          )}

                          {criandoResponsavel && (
                            <div className="mt-3 space-y-3 rounded-xl border border-[#C6A15B]/60 bg-[#FFFDF9] p-3.5">
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#173F35]">
                                Novo responsável (criado nesta etapa)
                              </p>
                              <div>
                                <label
                                  htmlFor="inline-resp-nome"
                                  className="block text-xs font-semibold text-[#1E2420]"
                                >
                                  Nome do responsável
                                </label>
                                <input
                                  ref={inputNovoRespRef}
                                  id="inline-resp-nome"
                                  type="text"
                                  value={novoRespNome}
                                  onChange={(e) =>
                                    setNovoRespNome(e.target.value)
                                  }
                                  placeholder="Ex.: Suellem ou Lia"
                                  className="mt-1 min-h-[38px] w-full rounded-lg border border-[#D7CBB8] bg-[#FFF8EE] px-3 py-1.5 text-sm text-[#1E2420]"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor="inline-resp-email"
                                  className="block text-xs font-semibold text-[#1E2420]"
                                >
                                  E-mail do responsável
                                </label>
                                <input
                                  id="inline-resp-email"
                                  type="email"
                                  value={novoRespEmail}
                                  onChange={(e) =>
                                    setNovoRespEmail(e.target.value)
                                  }
                                  placeholder="responsavel@exemplo.com (opcional no rascunho)"
                                  className="mt-1 min-h-[38px] w-full rounded-lg border border-[#D7CBB8] bg-[#FFF8EE] px-3 py-1.5 text-sm text-[#1E2420]"
                                />
                              </div>
                              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E2420]">
                                <input
                                  type="checkbox"
                                  checked={novoRespParticipa}
                                  onChange={(e) =>
                                    setNovoRespParticipa(e.target.checked)
                                  }
                                  className="h-4 w-4 accent-[#173F35]"
                                />
                                <span>
                                  Este responsável também participa do sorteio
                                </span>
                              </label>
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={handleConfirmarResponsavelInline}
                                  className="min-h-[36px] cursor-pointer rounded-lg bg-[#173F35] px-3.5 py-1.5 text-xs font-semibold text-[#FFF8EE] hover:bg-[#102D26]"
                                >
                                  Criar e vincular responsável
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-4">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E2420]">
                            <input
                              type="checkbox"
                              checked={crianca}
                              onChange={(e) => setCrianca(e.target.checked)}
                              className="h-4 w-4 accent-[#173F35]"
                            />
                            <span>Criança</span>
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E2420]">
                            <input
                              type="checkbox"
                              checked={semEmailProprio}
                              onChange={(e) =>
                                setSemEmailProprio(e.target.checked)
                              }
                              className="h-4 w-4 accent-[#173F35]"
                            />
                            <span>Sem e-mail próprio</span>
                          </label>
                        </div>

                        <div className="space-y-2 border-t border-[#E3D8C6] pt-3">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E2420]">
                            <input
                              type="checkbox"
                              checked={usarEmailResponsavel}
                              onChange={(e) =>
                                setUsarEmailResponsavel(e.target.checked)
                              }
                              className="h-4 w-4 accent-[#173F35]"
                            />
                            <span>
                              Receber pelo mesmo e-mail do responsável
                            </span>
                          </label>
                          {!usarEmailResponsavel && (
                            <div>
                              <label
                                htmlFor="pessoa-email-dep"
                                className="block text-xs font-medium text-[#1E2420]"
                              >
                                E-mail específico para este dependente
                              </label>
                              <input
                                id="pessoa-email-dep"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="nome@exemplo.com"
                                className="mt-1 min-h-[38px] w-full rounded-lg border border-[#D7CBB8] bg-white px-3 py-1.5 text-sm text-[#1E2420]"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </fieldset>
                ) : (
                  <div>
                    <label
                      htmlFor="pessoa-email-resp"
                      className="block text-sm font-semibold text-[#1E2420]"
                    >
                      E-mail do responsável
                    </label>
                    <input
                      id="pessoa-email-resp"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="responsavel@exemplo.com (opcional no rascunho)"
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                    />
                  </div>
                )}

                {/* 4. Núcleo familiar opcional */}
                {participa && (
                  <div>
                    <label
                      htmlFor="pessoa-nucleo"
                      className="block text-sm font-medium text-[#1E2420]"
                    >
                      Núcleo familiar (opcional)
                    </label>
                    <input
                      id="pessoa-nucleo"
                      type="text"
                      list="nucleos-existentes"
                      value={nucleoBloqueado}
                      onChange={(e) => setNucleoBloqueado(e.target.value)}
                      placeholder="Ex.: Casa da Ana"
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                    />
                    <datalist id="nucleos-existentes">
                      {nucleosExistentes.map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                    <p className="mt-1 text-xs text-[#525B55]">
                      Integrantes do mesmo núcleo ficam impedidos de se tirar.
                    </p>
                  </div>
                )}

                <section
                  aria-label="Prévia dos bloqueios"
                  aria-live="polite"
                  className="space-y-2 rounded-xl border border-[#C6A15B]/60 bg-[#FDF3DF] p-4 text-sm text-[#4A3820]"
                >
                  <h4 className="font-semibold">
                    Prévia dos bloqueios antes de salvar
                  </h4>
                  {novosBloqueios.map(([id, texto]) => (
                    <p key={id}>Novo bloqueio: {texto}</p>
                  ))}
                  {bloqueiosRemovidos.map(([id, texto]) => (
                    <p key={id}>Bloqueio removido: {texto}</p>
                  ))}
                  {novosBloqueios.length === 0 &&
                    bloqueiosRemovidos.length === 0 && (
                      <p>Nenhuma mudança nos bloqueios automáticos.</p>
                    )}
                  <p>
                    {previa.tipo === "erro_cadastro"
                      ? previa.mensagem
                      : descreverDiagnostico(previa.diagnostico, listaPrevia)
                          .detalhe}
                  </p>
                </section>

                <div className="flex flex-col-reverse gap-2 border-t border-[#E3D8C6] pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={fecharDialogo}
                    className="min-h-[42px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-white px-4 py-2 text-sm font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[42px] cursor-pointer rounded-xl bg-[#8B2635] px-5 py-2 text-sm font-semibold text-[#FFF8EE] transition hover:bg-[#701D2A]"
                  >
                    {editandoId ? "Salvar alterações" : "Adicionar à lista"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
