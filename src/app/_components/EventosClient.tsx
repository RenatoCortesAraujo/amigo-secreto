"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, criarEvento, listarEventos } from "../_lib/api";
import {
  formatarDataAtualizacao,
  type EventoResumo,
} from "../_lib/types";
import AppShellAutenticado from "./AppShellAutenticado";

interface EventosClientProps {
  abrirCriacaoInicial?: boolean;
}

function normalizarTexto(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export default function EventosClient({
  abrirCriacaoInicial = false,
}: EventosClientProps) {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);
  const [eventos, setEventos] = useState<EventoResumo[]>([]);
  const [modoLocal, setModoLocal] = useState(false);
  const [organizador, setOrganizador] = useState("Organizador");

  const [busca, setBusca] = useState("");
  const [formularioAberto, setFormularioAberto] = useState(abrirCriacaoInicial);
  const [nomeNovoEvento, setNomeNovoEvento] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const botaoCriarRef = useRef<HTMLButtonElement | null>(null);
  const inputNomeRef = useRef<HTMLInputElement | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const dados = await listarEventos();
      const ordenados = [...dados.eventos].sort((a, b) => {
        const ta = Date.parse(a.atualizadoEm || "");
        const tb = Date.parse(b.atualizadoEm || "");
        if (!Number.isNaN(ta) && !Number.isNaN(tb) && tb !== ta) {
          return tb - ta;
        }
        return 0;
      });
      setEventos(ordenados);
      setModoLocal(Boolean(dados.local));
      setOrganizador(dados.organizador || "Organizador");
      setAutenticado(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        const destino = abrirCriacaoInicial
          ? "/login?next=%2Feventos%3Fcriar%3D1"
          : "/login?next=%2Feventos";
        router.replace(destino);
      } else {
        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar seus eventos.",
        );
      }
    } finally {
      setCarregando(false);
    }
  }, [abrirCriacaoInicial, router]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (formularioAberto && autenticado) {
      inputNomeRef.current?.focus();
    }
  }, [formularioAberto, autenticado]);

  function abrirFormularioCriacao() {
    setErro(null);
    setFormularioAberto(true);
    setTimeout(() => {
      inputNomeRef.current?.focus();
    }, 20);
  }

  function fecharFormularioCriacao() {
    setFormularioAberto(false);
    setNomeNovoEvento("");
    setErro(null);
    setTimeout(() => {
      botaoCriarRef.current?.focus();
    }, 20);
  }

  async function handleCriarEvento(e: React.FormEvent) {
    e.preventDefault();
    const nome = nomeNovoEvento.trim();
    if (!nome) {
      setErro("Informe um nome para o evento.");
      inputNomeRef.current?.focus();
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      const painel = await criarEvento(nome);
      setNomeNovoEvento("");
      router.push(`/eventos/${painel.id}`);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : "Não foi possível criar o evento.",
      );
      setEnviando(false);
    }
  }

  const eventosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    if (!termo) return eventos;
    return eventos.filter((ev) => normalizarTexto(ev.nome).includes(termo));
  }, [eventos, busca]);

  const destaque = eventos[0] ?? null;
  const eventosConfirmados = useMemo(
    () => eventos.filter((ev) => ev.confirmado),
    [eventos],
  );

  if (carregando || !autenticado) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8EE] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#E3D8C6] border-t-[#173F35]" />
          <p className="text-sm font-medium text-[#525B55]">
            {erro ? erro : "Carregando seus eventos..."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <AppShellAutenticado
      organizador={organizador}
      modoLocal={modoLocal}
      ativo="eventos"
    >
      <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
        {/* Cabeçalho */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3D8C6] pb-5">
          <div>
            <h1 className="font-serif text-3xl text-[#8B2635] sm:text-4xl">
              Meus eventos
            </h1>
            <p className="mt-1 text-sm text-[#525B55]">
              Organize novos sorteios ou acompanhe os envios em andamento.
            </p>
          </div>

          <button
            ref={botaoCriarRef}
            type="button"
            onClick={() =>
              formularioAberto
                ? fecharFormularioCriacao()
                : abrirFormularioCriacao()
            }
            aria-expanded={formularioAberto}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#8B2635] px-5 py-2.5 text-sm font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A]"
          >
            <span>Criar evento</span>
            <span aria-hidden="true">{formularioAberto ? "×" : "+"}</span>
          </button>
        </header>

        {erro && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-3 text-sm text-[#8B2635]"
          >
            {erro}
          </div>
        )}

        {/* Formulário sob demanda */}
        {formularioAberto && (
          <section
            aria-label="Criar novo evento"
            className="animate-pop-in mt-6 rounded-2xl border border-[#C6A15B]/60 bg-[#FFFDF9] p-5 shadow-sm sm:p-6"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                fecharFormularioCriacao();
              }
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl text-[#173F35]">
                  Novo amigo secreto
                </h2>
                <p className="mt-0.5 text-sm text-[#525B55]">
                  Dê um nome ao evento para começar a cadastrar a família.
                </p>
              </div>
              <button
                type="button"
                onClick={fecharFormularioCriacao}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-[#525B55] hover:bg-[#F7EFE2]"
              >
                Cancelar
              </button>
            </div>

            <form
              onSubmit={handleCriarEvento}
              className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label
                  htmlFor="novo-evento-nome"
                  className="block text-sm font-semibold text-[#1E2420]"
                >
                  Nome do evento
                </label>
                <input
                  ref={inputNomeRef}
                  id="novo-evento-nome"
                  type="text"
                  value={nomeNovoEvento}
                  onChange={(e) => setNomeNovoEvento(e.target.value)}
                  placeholder="Ex.: Natal da Família 2026"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-4 py-2 text-sm text-[#1E2420] placeholder:text-[#7B827D] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={enviando}
                className="min-h-[44px] cursor-pointer rounded-xl bg-[#8B2635] px-6 py-2.5 text-sm font-semibold text-[#FFF8EE] transition hover:bg-[#701D2A] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {enviando ? "Criando..." : "Criar e abrir"}
              </button>
            </form>
          </section>
        )}

        {/* Zero eventos */}
        {eventos.length === 0 ? (
          <section className="mt-8 rounded-2xl border border-dashed border-[#C6A15B] bg-[#FFFDF9] p-8 text-center sm:p-10">
            <h2 className="font-serif text-2xl text-[#173F35]">
              Nenhum amigo secreto por aqui ainda
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#525B55]">
              Crie seu primeiro evento para adicionar adultos, dependentes na
              mesma caixa de e-mail e regras de bloqueio da família.
            </p>
            {!formularioAberto && (
              <button
                type="button"
                onClick={abrirFormularioCriacao}
                className="mt-6 inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#8B2635] px-6 py-2.5 text-sm font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A]"
              >
                Criar primeiro evento +
              </button>
            )}
          </section>
        ) : (
          <div className="mt-6 space-y-8">
            {/* Destaque do evento mais recente */}
            {destaque && (
              <section aria-label="Retomar evento mais recente">
                <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#173F35] p-5 text-[#FFF8EE] shadow-md sm:flex-row sm:items-center sm:p-6">
                  <div className="flex min-w-0 items-center gap-4">
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#C6A15B]/45 bg-[#102D26] text-[#C6A15B]"
                    >
                      <svg
                        className="h-6 w-6"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <rect x="3" y="8" width="18" height="13" rx="2" />
                        <path d="M12 8v13M3 12h18M12 8c-1.5-3-5-3-5-1s2.5 1 5 1Zm0 0c1.5-3 5-3 5-1s-2.5 1-5 1Z" />
                      </svg>
                    </div>

                    <div className="min-w-0 border-l border-[#FFF8EE]/20 pl-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F5DFB5]">
                        Último evento alterado
                      </p>
                      <h2 className="truncate font-serif text-xl text-white sm:text-2xl">
                        {destaque.nome}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#FFF8EE]/80 sm:text-sm">
                        {destaque.participantes}{" "}
                        {destaque.participantes === 1
                          ? "participante"
                          : "participantes"}{" "}
                        ·{" "}
                        {destaque.confirmado ? "Sorteio confirmado" : "Rascunho"}
                        {destaque.atualizadoEm
                          ? ` · ${formatarDataAtualizacao(destaque.atualizadoEm)}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/eventos/${destaque.id}`}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FFF8EE]/45 bg-[#102D26] px-5 py-2.5 text-sm font-semibold text-[#FFF8EE] transition hover:border-[#C6A15B] hover:bg-[#173F35]"
                  >
                    <span>
                      {destaque.confirmado
                        ? "Acompanhar envios"
                        : "Continuar organização"}
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </section>
            )}

            {/* Lista pesquisável */}
            <section aria-labelledby="todos-eventos-titulo">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h2
                  id="todos-eventos-titulo"
                  className="font-serif text-xl text-[#1E2420]"
                >
                  Todos os eventos ({eventos.length})
                </h2>

                <div className="relative w-full sm:w-72">
                  <label htmlFor="buscar-evento" className="sr-only">
                    Buscar evento por nome
                  </label>
                  <input
                    id="buscar-evento"
                    type="search"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar evento por nome..."
                    className="min-h-[40px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] py-2 pr-8 pl-3.5 text-sm text-[#1E2420] placeholder:text-[#7B827D] focus:bg-white"
                  />
                  {busca && (
                    <button
                      type="button"
                      onClick={() => setBusca("")}
                      aria-label="Limpar busca"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded px-1 text-xs font-bold text-[#525B55] hover:text-[#1E2420]"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {eventosFiltrados.length === 0 ? (
                <div className="mt-4 rounded-xl border border-[#E3D8C6] bg-[#FFFDF9] p-6 text-center text-sm text-[#525B55]">
                  Nenhum evento encontrado para “{busca}”.
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[#E3D8C6] border-y border-[#E3D8C6]">
                  {eventosFiltrados.map((evento) => {
                    const dataFmt = formatarDataAtualizacao(evento.atualizadoEm);
                    const acaoTexto = evento.confirmado
                      ? "Acompanhar envios"
                      : "Continuar organização";
                    return (
                      <li key={evento.id}>
                        <Link
                          href={`/eventos/${evento.id}`}
                          className="group flex flex-col justify-between gap-2 py-4 transition hover:bg-[#F7EFE2]/60 sm:flex-row sm:items-center sm:px-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C6A15B]/50 bg-[#FFFDF9] text-[#8B2635]"
                              >
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                >
                                  <rect x="3" y="8" width="18" height="13" rx="2" />
                                  <path d="M12 8v13M3 12h18" />
                                </svg>
                              </span>
                              <span className="truncate font-semibold text-[#1E2420] group-hover:text-[#8B2635]">
                                {evento.nome}
                              </span>
                            </div>

                            {/* Segunda linha no celular (estado, participantes e data) */}
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-xs text-[#525B55] sm:hidden">
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${
                                  evento.confirmado
                                    ? "border-[#173F35]/20 bg-[#EBF5EE] text-[#173F35]"
                                    : "border-[#C6A15B]/50 bg-[#FDF3DF] text-[#6B4A10]"
                                }`}
                              >
                                {evento.confirmado ? "Confirmado" : "Rascunho"}
                              </span>
                              <span>
                                {evento.participantes}{" "}
                                {evento.participantes === 1
                                  ? "participante"
                                  : "participantes"}
                              </span>
                              {dataFmt && <span>{dataFmt}</span>}
                            </div>
                          </div>

                          {/* Colunas alinhadas no desktop */}
                          <div className="hidden shrink-0 items-center gap-4 text-xs sm:flex">
                            <span className="w-28 text-right text-[#525B55]">
                              {evento.participantes}{" "}
                              {evento.participantes === 1
                                ? "participante"
                                : "participantes"}
                            </span>
                            <span
                              className={`inline-flex min-w-[92px] justify-center rounded-full border px-2.5 py-0.5 font-semibold ${
                                evento.confirmado
                                  ? "border-[#173F35]/20 bg-[#EBF5EE] text-[#173F35]"
                                  : "border-[#C6A15B]/50 bg-[#FDF3DF] text-[#6B4A10]"
                              }`}
                            >
                              {evento.confirmado ? "Confirmado" : "Rascunho"}
                            </span>
                            <span className="w-32 text-right text-[#525B55]">
                              {dataFmt || "—"}
                            </span>
                            <span className="inline-flex min-w-[152px] items-center justify-end gap-1 font-semibold text-[#173F35] group-hover:text-[#8B2635]">
                              <span>{acaoTexto}</span>
                              <span aria-hidden="true">→</span>
                            </span>
                          </div>

                          {/* Ação no celular */}
                          <div className="pl-11 text-xs font-semibold text-[#173F35] sm:hidden">
                            {acaoTexto} →
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Área discreta de ferramentas de desenvolvimento */}
            {modoLocal && (
              <details className="rounded-xl border border-[#E3D8C6] bg-[#FFFDF9] p-4 text-xs text-[#525B55]">
                <summary className="cursor-pointer font-semibold text-[#173F35]">
                  Ferramentas de desenvolvimento (e-mail simulado)
                </summary>
                <p className="mt-2">
                  Os e-mails confirmados neste ambiente ficam disponíveis na
                  caixa local de cada evento.
                </p>
                {eventosConfirmados.length > 0 ? (
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {eventosConfirmados.map((ev) => (
                      <li key={ev.id}>
                        <Link
                          href={`/eventos/${ev.id}/caixa`}
                          className="inline-flex items-center rounded-lg border border-[#D7CBB8] bg-[#FFF8EE] px-3 py-1.5 font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                        >
                          Caixa: {ev.nome}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 italic">
                    Confirme um evento para inspecionar as mensagens geradas.
                  </p>
                )}
              </details>
            )}
          </div>
        )}
      </main>
    </AppShellAutenticado>
  );
}
