"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ApiError,
  carregarPainel,
  confirmarEvento,
  editarEvento,
} from "../_lib/api";
import {
  agruparPorEmail,
  descreverDiagnostico,
  validarCadastroLocal,
} from "../_lib/regras-texto";
import {
  emailValido,
  type Painel,
  type Pessoa,
  type Regra,
} from "../_lib/types";
import AppShellAutenticado from "./AppShellAutenticado";
import CadastroPessoas from "./CadastroPessoas";
import PainelConfirmado from "./PainelConfirmado";
import RegrasEditor from "./RegrasEditor";
import RevisaoConfirmacao from "./RevisaoConfirmacao";

interface EventoClientProps {
  eventoId: string;
}

type AbaEtapa = "pessoas" | "regras" | "revisao";

function sanitizarPessoasParaEnvio(pessoas: Pessoa[]): Pessoa[] {
  const porId = new Map(pessoas.map((p) => [p.id, p]));
  return pessoas.map((p) => {
    const resp = p.responsavelId ? porId.get(p.responsavelId) : undefined;
    const contatoRef = p.contatoId ? porId.get(p.contatoId) : undefined;
    const email = (
      p.email.trim() ||
      (contatoRef ? contatoRef.email.trim() : "") ||
      (resp ? resp.email.trim() : "")
    ).toLowerCase();
    const item: Pessoa = {
      id: p.id,
      nome: p.nome.trim(),
      email,
      participa: Boolean(p.participa),
    };
    if (p.responsavelId && p.responsavelId.trim() !== "") {
      item.responsavelId = p.responsavelId.trim();
    }
    if (
      contatoRef &&
      contatoRef.id !== p.id &&
      contatoRef.email.trim().toLowerCase() === email &&
      email !== ""
    ) {
      item.contatoId = contatoRef.id;
    }
    if (
      p.nucleoBloqueado &&
      p.nucleoBloqueado.trim() !== "" &&
      item.participa
    ) {
      item.nucleoBloqueado = p.nucleoBloqueado.trim();
    }
    if (p.crianca) item.crianca = true;
    if (p.semEmailProprio) item.semEmailProprio = true;
    return item;
  });
}

export default function EventoClient({ eventoId }: EventoClientProps) {
  const [painel, setPainel] = useState<Painel | null>(null);
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [regras, setRegras] = useState<Regra[]>([]);
  const [alteracoesPendentes, setAlteracoesPendentes] = useState(false);
  const [aceitePreferencias, setAceitePreferencias] = useState(false);
  const [aba, setAba] = useState<AbaEtapa>("pessoas");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [naoAutorizado, setNaoAutorizado] = useState(false);
  const [avisoSalvo, setAvisoSalvo] = useState<string | null>(null);

  const sincronizarComPainel = useCallback((dados: Painel) => {
    setPainel(dados);
    setPessoas(dados.pessoas);
    setRegras(dados.regras);
    setAlteracoesPendentes(false);
    setAceitePreferencias(false);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    setNaoAutorizado(false);
    try {
      const dados = await carregarPainel(eventoId);
      sincronizarComPainel(dados);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setNaoAutorizado(true);
      } else {
        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar o evento.",
        );
      }
    } finally {
      setCarregando(false);
    }
  }, [eventoId, sincronizarComPainel]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function handlePessoasChange(novasPessoas: Pessoa[]) {
    const participantesIds = new Set(
      novasPessoas.filter((p) => p.participa).map((p) => p.id),
    );
    const regrasLimpas = regras.filter(
      (r) => participantesIds.has(r.de) && participantesIds.has(r.para),
    );
    setPessoas(novasPessoas);
    setRegras(regrasLimpas);
    setAlteracoesPendentes(true);
    setAceitePreferencias(false);
    setAvisoSalvo(null);
    setErro(null);
  }

  function handleRegrasChange(novasRegras: Regra[]) {
    setRegras(novasRegras);
    setAlteracoesPendentes(true);
    setAceitePreferencias(false);
    setAvisoSalvo(null);
    setErro(null);
  }

  const previewLocal = useMemo(
    () => validarCadastroLocal(pessoas, regras),
    [pessoas, regras],
  );

  const diagnosticoInfo = useMemo(() => {
    if (previewLocal.tipo === "erro_cadastro") {
      return {
        titulo: "Revise os participantes",
        detalhe: previewLocal.mensagem,
        tom: "erro" as const,
        causaVinculo: false,
      };
    }
    const diag = alteracoesPendentes
      ? previewLocal.diagnostico
      : (painel?.diagnostico ?? previewLocal.diagnostico);
    return descreverDiagnostico(diag, pessoas);
  }, [previewLocal, alteracoesPendentes, painel?.diagnostico, pessoas]);

  const participantes = useMemo(
    () => pessoas.filter((p) => p.participa),
    [pessoas],
  );
  const responsaveisApenas = useMemo(
    () => pessoas.filter((p) => !p.participa),
    [pessoas],
  );
  const gruposValidos = useMemo(
    () => agruparPorEmail(participantes).filter((g) => !g.pendente),
    [participantes],
  );
  const contatosPendentes = useMemo(
    () => participantes.filter((p) => !emailValido(p.email)).length,
    [participantes],
  );

  async function persistirEdicao(): Promise<Painel | null> {
    if (!painel) return null;
    if (previewLocal.tipo === "erro_cadastro") {
      setErro(previewLocal.mensagem);
      return null;
    }

    const pessoasProntas = sanitizarPessoasParaEnvio(pessoas);
    const pessoaInvalida = pessoasProntas.find(
      (p) => !p.nome || (p.email !== "" && !emailValido(p.email)),
    );
    if (pessoaInvalida) {
      setErro(
        `Verifique o nome e o e-mail de "${pessoaInvalida.nome || "participante"}".`,
      );
      return null;
    }

    setSalvando(true);
    setErro(null);
    setAvisoSalvo(null);
    try {
      const atualizado = await editarEvento({
        id: painel.id,
        versao: painel.versao,
        pessoas: pessoasProntas,
        regras,
      });
      setPainel(atualizado);
      setAceitePreferencias(false);
      setPessoas(atualizado.pessoas);
      setRegras(atualizado.regras);
      setAlteracoesPendentes(false);
      setAvisoSalvo("Rascunho salvo e validado no servidor.");
      return atualizado;
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar as alterações.",
      );
      return null;
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvar() {
    await persistirEdicao();
  }

  async function handleConfirmar() {
    if (!painel) return;
    setErro(null);
    setAvisoSalvo(null);

    let painelAtual = painel;
    if (alteracoesPendentes) {
      const salvo = await persistirEdicao();
      if (!salvo) return;
      painelAtual = salvo;
    }

    const pendentes = painelAtual.pessoas.filter(
      (p) => p.participa && !emailValido(p.email),
    );
    if (pendentes.length > 0) {
      setErro(
        `Complete os e-mails pendentes antes de confirmar: ${pendentes
          .map((p) => p.nome)
          .join(", ")}.`,
      );
      return;
    }

    const diag = painelAtual.diagnostico;
    if (!diag || diag.estado === "impossivel") {
      setErro("Não é possível confirmar enquanto o sorteio for impossível.");
      return;
    }
    if (diag.estado === "revisar_preferencias" && !aceitePreferencias) {
      setErro("Aceite o mínimo de preferências antes de confirmar o sorteio.");
      return;
    }

    setConfirmando(true);
    try {
      const confirmado = await confirmarEvento({
        id: painelAtual.id,
        versao: painelAtual.versao,
        aceite: aceitePreferencias,
      });
      sincronizarComPainel(confirmado);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível confirmar o sorteio.",
      );
    } finally {
      setConfirmando(false);
    }
  }

  function handleVerRegra() {
    if (
      previewLocal.tipo === "diagnostico" &&
      previewLocal.diagnostico.estado === "impossivel" &&
      previewLocal.diagnostico.motivo === "minimo_de_duas_pessoas"
    ) {
      setAba("pessoas");
      return;
    }
    setAba("regras");
    const destinoId =
      regras.length > 0 && !diagnosticoInfo.causaVinculo
        ? "regras-manuais"
        : "regras-automaticas";
    setTimeout(() => {
      const el = document.getElementById(destinoId);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.focus({ preventScroll: true });
    }, 60);
  }

  function handleKeyDownTabs(e: React.KeyboardEvent, atual: AbaEtapa) {
    const ordem: AbaEtapa[] = ["pessoas", "regras", "revisao"];
    const idx = ordem.indexOf(atual);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const prox = ordem[(idx + 1) % ordem.length];
      setAba(prox);
      document.getElementById(`tab-${prox}`)?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const ant = ordem[(idx - 1 + ordem.length) % ordem.length];
      setAba(ant);
      document.getElementById(`tab-${ant}`)?.focus();
    }
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8EE] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#E3D8C6] border-t-[#173F35]" />
          <p className="text-sm font-medium text-[#525B55]">
            Carregando evento...
          </p>
        </div>
      </main>
    );
  }

  if (naoAutorizado) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8EE] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-8 text-center shadow-sm">
          <h1 className="font-serif text-2xl text-[#8B2635]">
            Sessão necessária
          </h1>
          <p className="mt-2 text-sm text-[#525B55]">
            Entre como organizador para acessar e editar este evento.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(`/eventos/${eventoId}`)}`}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#8B2635] px-5 py-2 text-sm font-semibold text-[#FFF8EE] hover:bg-[#701D2A]"
          >
            Ir para o login
          </Link>
        </div>
      </main>
    );
  }

  if (!painel) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-[#8B2635]/30 bg-[#FCECEE] p-6 text-[#8B2635]">
          <h1 className="font-serif text-2xl">Evento indisponível</h1>
          <p className="mt-1 text-sm">
            {erro ?? "Não foi possível localizar este evento."}
          </p>
          <Link
            href="/eventos"
            className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#1E2420] shadow-sm"
          >
            Voltar para meus eventos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <AppShellAutenticado
      organizador={painel.organizador}
      modoLocal={painel.local}
      ativo="evento"
    >
      <div className="relative">
        {/* Recorte fotográfico discreto no canto superior direito */}
        {!painel.confirmado && (
          <div
            aria-hidden="true"
            className="banner-photo-mask pointer-events-none absolute top-0 right-0 hidden h-36 w-72 overflow-hidden sm:block lg:h-40 lg:w-96"
          >
            <img
              src="/faixa.webp"
              alt=""
              className="h-full w-full object-cover object-center opacity-90"
            />
          </div>
        )}

        <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          <header className="border-b border-[#E3D8C6] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href="/eventos"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#173F35] hover:underline"
              >
                ← Meus eventos
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#E3D8C6] bg-[#FFFDF9] px-3 py-0.5 text-xs font-medium text-[#525B55]">
                  Versão {painel.versao}
                </span>
                <span
                  className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                    painel.confirmado
                      ? "border-[#173F35]/20 bg-[#EBF5EE] text-[#173F35]"
                      : "border-[#C6A15B]/60 bg-[#FDF3DF] text-[#6B4A10]"
                  }`}
                >
                  {painel.confirmado ? "Confirmado" : "Rascunho"}
                </span>
              </div>
            </div>

            <h1 className="mt-3 max-w-2xl font-serif text-3xl leading-tight text-[#8B2635] sm:text-4xl lg:text-[2.6rem]">
              {painel.nome}
            </h1>

            {!painel.confirmado && (
              <div
                role="tablist"
                aria-label="Etapas da organização"
                className="mt-5 flex gap-6 overflow-x-auto"
              >
                <button
                  id="tab-pessoas"
                  role="tab"
                  type="button"
                  aria-selected={aba === "pessoas"}
                  onClick={() => setAba("pessoas")}
                  onKeyDown={(e) => handleKeyDownTabs(e, "pessoas")}
                  className={`cursor-pointer border-b-2 pb-2.5 text-sm font-semibold whitespace-nowrap transition ${
                    aba === "pessoas"
                      ? "border-[#8B2635] text-[#8B2635]"
                      : "border-transparent text-[#525B55] hover:text-[#1E2420]"
                  }`}
                >
                  Pessoas ({pessoas.length})
                </button>
                <button
                  id="tab-regras"
                  role="tab"
                  type="button"
                  aria-selected={aba === "regras"}
                  onClick={() => setAba("regras")}
                  onKeyDown={(e) => handleKeyDownTabs(e, "regras")}
                  className={`cursor-pointer border-b-2 pb-2.5 text-sm font-semibold whitespace-nowrap transition ${
                    aba === "regras"
                      ? "border-[#8B2635] text-[#8B2635]"
                      : "border-transparent text-[#525B55] hover:text-[#1E2420]"
                  }`}
                >
                  Regras ({regras.length})
                </button>
                <button
                  id="tab-revisao"
                  role="tab"
                  type="button"
                  aria-selected={aba === "revisao"}
                  onClick={() => setAba("revisao")}
                  onKeyDown={(e) => handleKeyDownTabs(e, "revisao")}
                  className={`cursor-pointer border-b-2 pb-2.5 text-sm font-semibold whitespace-nowrap transition ${
                    aba === "revisao"
                      ? "border-[#8B2635] text-[#8B2635]"
                      : "border-transparent text-[#525B55] hover:text-[#1E2420]"
                  }`}
                >
                  Revisão
                </button>
              </div>
            )}
          </header>

          {painel.confirmado ? (
            <div className="mt-6">
              <PainelConfirmado
                painel={painel}
                onPainelAtualizado={sincronizarComPainel}
                onRecarregar={carregar}
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px] lg:items-start">
              {/* Diagnóstico: antes da lista no celular, ao lado no desktop */}
              <aside
                aria-label="Diagnóstico em tempo real"
                className="order-first space-y-5 lg:order-last lg:sticky lg:top-6"
              >
                <div
                  className={`rounded-xl border border-[#E3D8C6] border-l-4 p-4 ${
                    diagnosticoInfo.tom === "ok"
                      ? "border-l-[#173F35] bg-[#EBF5EE] text-[#173F35]"
                      : "border-l-[#C6A15B] bg-[#FDF3DF] text-[#1E2420]"
                  }`}
                >
                  <h2
                    className={`font-serif text-xl ${
                      diagnosticoInfo.tom === "ok"
                        ? "text-[#173F35]"
                        : "text-[#8B2635]"
                    }`}
                  >
                    {diagnosticoInfo.titulo}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3B433E]">
                    {diagnosticoInfo.detalhe}
                  </p>
                  {diagnosticoInfo.envolvidos && (
                    <p className="mt-2 text-xs text-[#525B55]">
                      {diagnosticoInfo.envolvidos}
                    </p>
                  )}

                  {diagnosticoInfo.tom === "erro" && (
                    <button
                      type="button"
                      onClick={handleVerRegra}
                      className="mt-3 cursor-pointer text-sm font-semibold text-[#8B2635] underline hover:text-[#701D2A]"
                    >
                      Ver regra
                    </button>
                  )}

                  {diagnosticoInfo.tom === "aviso" && (
                    <button
                      type="button"
                      onClick={() => setAba("revisao")}
                      className="mt-3 cursor-pointer text-sm font-semibold text-[#8B2635] underline hover:text-[#701D2A]"
                    >
                      Revisar ou aceitar
                    </button>
                  )}
                </div>

                <div className="border-t border-[#E3D8C6] pt-4">
                  <p className="font-serif text-2xl text-[#8B2635]">
                    {participantes.length}{" "}
                    {participantes.length === 1
                      ? "participante"
                      : "participantes"}
                  </p>
                  <p className="text-sm text-[#525B55]">
                    {gruposValidos.length}{" "}
                    {gruposValidos.length === 1
                      ? "endereço de e-mail"
                      : "endereços de e-mail"}
                  </p>
                  {contatosPendentes > 0 && (
                    <p className="mt-1 text-xs font-semibold text-[#6B4A10]">
                      {contatosPendentes}{" "}
                      {contatosPendentes === 1
                        ? "contato pendente"
                        : "contatos pendentes"}
                    </p>
                  )}
                  {responsaveisApenas.length > 0 && (
                    <p className="mt-1 text-xs text-[#525B55]">
                      {responsaveisApenas.length}{" "}
                      {responsaveisApenas.length === 1
                        ? "responsável fora do sorteio"
                        : "responsáveis fora do sorteio"}
                    </p>
                  )}
                </div>

                {alteracoesPendentes && (
                  <div className="rounded-xl border border-[#C6A15B]/60 bg-[#FFFDF9] p-3.5">
                    <p className="text-xs font-medium text-[#525B55]">
                      Você fez alterações ainda não gravadas no servidor.
                    </p>
                    <button
                      type="button"
                      onClick={handleSalvar}
                      disabled={
                        salvando || previewLocal.tipo === "erro_cadastro"
                      }
                      className="mt-2.5 min-h-[40px] w-full cursor-pointer rounded-xl bg-[#173F35] px-4 py-2 text-xs font-semibold text-[#FFF8EE] transition hover:bg-[#102D26] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {salvando ? "Salvando..." : "Salvar rascunho"}
                    </button>
                  </div>
                )}
              </aside>

              {/* Conteúdo principal da etapa */}
              <div className="order-last space-y-6 lg:order-first">
                {erro && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-3 text-sm text-[#8B2635]"
                  >
                    {erro}
                  </div>
                )}

                {avisoSalvo && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#173F35]/20 bg-[#EBF5EE] px-4 py-3 text-sm text-[#173F35]"
                  >
                    {avisoSalvo}
                  </div>
                )}

                {aba === "pessoas" && (
                  <div
                    role="tabpanel"
                    aria-labelledby="tab-pessoas"
                    className="space-y-6"
                  >
                    <CadastroPessoas
                      regras={regras}
                      pessoas={pessoas}
                      onChange={handlePessoasChange}
                    />
                    <div className="flex flex-wrap justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleSalvar}
                        disabled={
                          salvando || previewLocal.tipo === "erro_cadastro"
                        }
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-5 py-2 text-sm font-semibold text-[#1E2420] hover:bg-[#F7EFE2] disabled:opacity-50"
                      >
                        {salvando ? "Salvando..." : "Salvar rascunho"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAba("regras")}
                        className="min-h-[44px] cursor-pointer rounded-xl bg-[#173F35] px-5 py-2 text-sm font-semibold text-[#FFF8EE] hover:bg-[#102D26]"
                      >
                        Avançar para regras →
                      </button>
                    </div>
                  </div>
                )}

                {aba === "regras" && (
                  <div
                    role="tabpanel"
                    aria-labelledby="tab-regras"
                    className="space-y-6"
                  >
                    <RegrasEditor
                      pessoas={pessoas}
                      regras={regras}
                      onChange={handleRegrasChange}
                    />
                    <div className="flex flex-wrap justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setAba("pessoas")}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-5 py-2 text-sm font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                      >
                        ← Voltar para pessoas
                      </button>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleSalvar}
                          disabled={
                            salvando || previewLocal.tipo === "erro_cadastro"
                          }
                          className="min-h-[44px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-5 py-2 text-sm font-semibold text-[#1E2420] hover:bg-[#F7EFE2] disabled:opacity-50"
                        >
                          {salvando ? "Salvando..." : "Salvar rascunho"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAba("revisao")}
                          className="min-h-[44px] cursor-pointer rounded-xl bg-[#173F35] px-5 py-2 text-sm font-semibold text-[#FFF8EE] hover:bg-[#102D26]"
                        >
                          Ir para revisão →
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {aba === "revisao" && (
                  <div role="tabpanel" aria-labelledby="tab-revisao">
                    <RevisaoConfirmacao
                      pessoas={pessoas}
                      regras={regras}
                      previewLocal={previewLocal}
                      diagnosticoServidor={painel.diagnostico}
                      alteracoesPendentes={alteracoesPendentes}
                      aceitePreferencias={aceitePreferencias}
                      onAceiteChange={setAceitePreferencias}
                      onIrParaPessoas={() => setAba("pessoas")}
                      onIrParaRegras={() => setAba("regras")}
                      onSalvar={handleSalvar}
                      onConfirmar={handleConfirmar}
                      salvando={salvando}
                      confirmando={confirmando}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </AppShellAutenticado>
  );
}
