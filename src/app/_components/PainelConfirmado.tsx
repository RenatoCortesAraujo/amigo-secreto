"use client";
import DiagnosticoEmail from "./DiagnosticoEmail";
import { mensagensErro } from "../_lib/erros-email.mjs";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { corrigirEmail, retomarEnvios } from "../_lib/api";
import { conterFocoDialogo, useBloquearRolagemDialogo } from "../_lib/dialogo";
import {
  emailValido,
  formatarEstadoEntrega,
  type Entrega,
  type EstadoEntrega,
  type Painel,
  type Pessoa,
} from "../_lib/types";

interface PainelConfirmadoProps {
  painel: Painel;
  onPainelAtualizado: (novoPainel: Painel) => void;
  onRecarregar: () => Promise<void>;
}

interface GrupoEntrega {
  emailKey: string;
  email: string;
  itens: Array<{ pessoa: Pessoa; estado: EstadoEntrega }>;
  temPendenciaOuFalha: boolean;
}

export default function PainelConfirmado({
  painel,
  onPainelAtualizado,
  onRecarregar,
}: PainelConfirmadoProps) {
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [gruposExpandidos, setGruposExpandidos] = useState<
    Record<string, boolean>
  >({});

  const [alvoCorrecao, setAlvoCorrecao] = useState<Pessoa | null>(null);
  useBloquearRolagemDialogo(Boolean(alvoCorrecao));
  const [idsSelecionados, setIdsSelecionados] = useState<string[]>([]);
  const [novoEmail, setNovoEmail] = useState("");

  const gatilhoDialogoRef = useRef<HTMLElement | null>(null);
  const inputNovoEmailRef = useRef<HTMLInputElement | null>(null);

  const participantes = painel.pessoas.filter((p) => p.participa);
  const entregaPorPessoa = new Map<string, Entrega>();
  for (const e of painel.entregas) {
    entregaPorPessoa.set(e.pessoaId, e);
  }

  const contagem = {
    aceito: 0,
    pendente: 0,
    verificar: 0,
    falha: 0,
  };

  const gruposMapa = new Map<string, GrupoEntrega>();
  for (const pessoa of participantes) {
    const estado: EstadoEntrega =
      entregaPorPessoa.get(pessoa.id)?.estado ?? "pendente";
    contagem[estado] = (contagem[estado] ?? 0) + 1;

    const emailKey = pessoa.email.trim().toLowerCase();
    const grupo = gruposMapa.get(emailKey) ?? {
      emailKey,
      email: pessoa.email.trim(),
      itens: [],
      temPendenciaOuFalha: false,
    };
    grupo.itens.push({ pessoa, estado });
    if (estado !== "aceito") {
      grupo.temPendenciaOuFalha = true;
    }
    gruposMapa.set(emailKey, grupo);
  }

  // Priorizar falhas e pendências no topo
  const gruposOrdenados = Array.from(gruposMapa.values()).sort((a, b) => {
    if (a.temPendenciaOuFalha !== b.temPendenciaOuFalha) {
      return a.temPendenciaOuFalha ? -1 : 1;
    }
    return a.email.localeCompare(b.email, "pt-BR");
  });

  const haPendenciasOuFalhas =
    contagem.pendente > 0 || contagem.falha > 0 || contagem.verificar > 0;
  const todosAceitos =
    participantes.length > 0 && contagem.aceito === participantes.length;
  const motivosFalha = [
    ...new Set(painel.entregas.map((e) => e.erroCodigo).filter(Boolean)),
  ];

  useEffect(() => {
    if (alvoCorrecao) {
      setTimeout(() => {
        inputNovoEmailRef.current?.focus();
      }, 20);
    }
  }, [alvoCorrecao]);

  async function handleRetomar() {
    const revisado = contagem.verificar > 0;
    if (
      revisado &&
      !window.confirm(
        `Há ${contagem.verificar} envio(s) aguardando conferência. Verifique no histórico do serviço que essas mensagens não foram entregues. Retomar os envios do evento preservando os mesmos links e pares? Uma mensagem já entregue pode ser duplicada.`,
      )
    )
      return;
    setErro(null);
    setMensagemSucesso(null);
    setProcessando(true);
    try {
      const atualizado = await retomarEnvios({
        id: painel.id,
        versao: painel.versao,
        revisado,
      });
      onPainelAtualizado(atualizado);
      setMensagemSucesso("Processamento de envios pendentes concluído.");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível retomar os envios.",
      );
    } finally {
      setProcessando(false);
    }
  }

  function abrirCorrecao(
    pessoa: Pessoa,
    acionador: HTMLElement,
    selecionarTodas = false,
  ) {
    gatilhoDialogoRef.current = acionador;
    setErro(null);
    setMensagemSucesso(null);
    setAlvoCorrecao(pessoa);
    if (selecionarTodas) {
      const mesmo = participantes
        .filter(
          (p) =>
            p.email.trim().toLowerCase() === pessoa.email.trim().toLowerCase(),
        )
        .map((p) => p.id);
      setIdsSelecionados(mesmo);
    } else {
      setIdsSelecionados([pessoa.id]);
    }
    setNovoEmail(pessoa.email);
  }

  function fecharCorrecao() {
    setAlvoCorrecao(null);
    setIdsSelecionados([]);
    setNovoEmail("");
    const alvo = gatilhoDialogoRef.current;
    setTimeout(() => {
      alvo?.focus();
    }, 20);
  }

  function alternarIdCorrecao(id: string) {
    setIdsSelecionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleCorrigirEmail(e: React.FormEvent) {
    e.preventDefault();
    const emailLimpo = novoEmail.trim();
    if (idsSelecionados.length === 0) {
      setErro("Selecione pelo menos uma inscrição para corrigir o e-mail.");
      return;
    }
    if (!emailLimpo || !emailValido(emailLimpo)) {
      setErro("Informe um endereço de e-mail válido.");
      return;
    }

    setErro(null);
    setMensagemSucesso(null);
    setProcessando(true);
    try {
      const atualizado = await corrigirEmail({
        id: painel.id,
        versao: painel.versao,
        ids: idsSelecionados,
        email: emailLimpo,
      });
      onPainelAtualizado(atualizado);
      fecharCorrecao();
      setMensagemSucesso(
        "E-mail atualizado, link anterior revogado e novo envio emitido.",
      );
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível corrigir o endereço de e-mail.",
      );
    } finally {
      setProcessando(false);
    }
  }

  const inscricoesMesmoEmail = alvoCorrecao
    ? participantes.filter(
        (p) =>
          p.email.trim().toLowerCase() ===
          alvoCorrecao.email.trim().toLowerCase(),
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Faixa verde-pinho de sorteio confirmado */}
      <section className="relative overflow-hidden rounded-2xl bg-[#173F35] px-5 py-4 text-[#FFF8EE] shadow-sm sm:px-6">
        <div
          aria-hidden="true"
          className="banner-photo-mask pointer-events-none absolute inset-y-0 right-0 hidden w-48 opacity-45 sm:block"
        >
          <img
            src="/faixa.webp"
            alt=""
            className="h-full w-full object-cover"
          />
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C6A15B] bg-[#102D26] text-[#F5DFB5]"
            >
              {todosAceitos ? (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M12 8v5M12 17h.01" />
                </svg>
              )}
            </span>

            <div>
              <p className="font-serif text-lg text-white sm:text-xl">
                Sorteio confirmado · {contagem.aceito} de {participantes.length}{" "}
                envios aceitos
              </p>
              <p className="text-xs text-[#FFF8EE]/80">
                Os pares sorteados permanecem em segredo para manter a surpresa.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {painel.local && (
              <Link
                href={`/eventos/${painel.id}/caixa`}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#C6A15B]/60 bg-[#102D26] px-3.5 py-1.5 text-xs font-semibold text-[#F5DFB5] transition hover:bg-[#173F35]"
              >
                Abrir caixa (dev)
              </Link>
            )}
            <button
              type="button"
              onClick={() => void onRecarregar()}
              disabled={processando}
              className="min-h-[38px] cursor-pointer rounded-xl border border-[#FFF8EE]/35 bg-[#102D26]/70 px-3.5 py-1.5 text-xs font-semibold text-[#FFF8EE] transition hover:bg-[#102D26] disabled:opacity-60"
            >
              Atualizar
            </button>
          </div>
        </div>
      </section>

      {motivosFalha.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] p-4 text-sm text-[#8B2635]"
        >
          {motivosFalha.map((codigo) => (
            <p key={codigo}>
              {mensagensErro[codigo!] ||
                "O envio precisa ser conferido antes de retomar."}
            </p>
          ))}
        </div>
      )}
      {/* Prioridade: falhas ou pendências em destaque antes da lista */}
      {haPendenciasOuFalhas && (
        <section
          role="region"
          aria-label="Envios que exigem atenção"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[#8B2635]/30 border-l-4 border-l-[#8B2635] bg-[#FCECEE] p-5 sm:flex-row sm:items-center"
        >
          <div>
            <h2 className="font-serif text-xl text-[#8B2635]">
              {contagem.falha > 0
                ? `${contagem.falha} ${
                    contagem.falha === 1 ? "envio falhou" : "envios falharam"
                  }`
                : "Envios pendentes de processamento"}
            </h2>
            <p className="mt-1 text-sm text-[#4A2127]">
              {contagem.pendente > 0 && `${contagem.pendente} pendente(s). `}
              {contagem.verificar > 0 &&
                `${contagem.verificar} para verificar antes de reenviar. `}
              Você pode retomar os envios pendentes ou corrigir um endereço de
              e-mail abaixo preservando os mesmos pares.
            </p>
            <DiagnosticoEmail />
          </div>

          <button
            type="button"
            onClick={handleRetomar}
            disabled={processando}
            className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-[#8B2635] px-5 py-2.5 text-sm font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {processando ? "Processando..." : "Retomar envios"}
          </button>
        </section>
      )}

      {erro && (
        <div
          role="alert"
          className="rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-3 text-sm text-[#8B2635]"
        >
          {erro}
        </div>
      )}

      {mensagemSucesso && (
        <div
          role="status"
          className="rounded-xl border border-[#173F35]/20 bg-[#EBF5EE] px-4 py-3 text-sm text-[#173F35]"
        >
          {mensagemSucesso}
        </div>
      )}

      {/* Lista agrupada por endereço de entrega */}
      <section aria-labelledby="titulo-entregas">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="titulo-entregas"
              className="font-serif text-2xl text-[#1E2420]"
            >
              Entregas
            </h2>
            <p className="text-xs text-[#525B55]">
              Endereços compartilhados podem ser expandidos para conferir cada
              inscrição individualmente.
            </p>
          </div>

          {!haPendenciasOuFalhas && (
            <span className="text-xs font-medium text-[#173F35]">
              {contagem.aceito} de {participantes.length} aceitos pelo provedor
            </span>
          )}
        </div>

        <ul className="mt-4 divide-y divide-[#E3D8C6] border-y border-[#E3D8C6]">
          {gruposOrdenados.map((grupo) => {
            const compartilhado = grupo.itens.length > 1;
            const expandido = Boolean(gruposExpandidos[grupo.emailKey]);

            if (!compartilhado) {
              const { pessoa, estado } = grupo.itens[0];
              const info = formatarEstadoEntrega(estado);
              return (
                <li
                  key={grupo.emailKey}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#8B2635]/35 bg-[#FFFDF9] text-[#8B2635]"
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

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#1E2420]">
                          {pessoa.nome}
                        </span>
                        <span
                          title={info.descricao}
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.classe}`}
                        >
                          {info.rotulo}
                        </span>
                      </div>
                      <p className="mt-0.5 break-all text-xs text-[#525B55]">
                        {grupo.email}
                      </p>
                    </div>
                  </div>

                  <div className="pl-11 sm:pl-0">
                    <button
                      type="button"
                      onClick={(e) => abrirCorrecao(pessoa, e.currentTarget)}
                      className="min-h-[36px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2]"
                    >
                      Corrigir e-mail
                    </button>
                  </div>
                </li>
              );
            }

            const aceitosNoGrupo = grupo.itens.filter(
              (i) => i.estado === "aceito",
            ).length;
            const falhasNoGrupo = grupo.itens.filter(
              (i) => i.estado === "falha",
            ).length;

            return (
              <li key={grupo.emailKey} className="py-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C6A15B] bg-[#FFFDF9] text-[#173F35]"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="M3 7l9 6 9-6" />
                      </svg>
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-all font-semibold text-[#1E2420]">
                          {grupo.email}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            falhasNoGrupo > 0
                              ? "border-[#8B2635]/30 bg-[#FCECEE] text-[#8B2635]"
                              : aceitosNoGrupo === grupo.itens.length
                                ? "border-[#173F35]/20 bg-[#EBF5EE] text-[#173F35]"
                                : "border-[#C6A15B]/60 bg-[#FDF3DF] text-[#6B4A10]"
                          }`}
                        >
                          {aceitosNoGrupo} de {grupo.itens.length} aceitos
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#525B55]">
                        Caixa compartilhada ({grupo.itens.length} inscrições):{" "}
                        {grupo.itens.map((i) => i.pessoa.nome).join(", ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-11 sm:pl-0">
                    <button
                      type="button"
                      aria-expanded={expandido}
                      onClick={() =>
                        setGruposExpandidos((prev) => ({
                          ...prev,
                          [grupo.emailKey]: !expandido,
                        }))
                      }
                      className="min-h-[36px] cursor-pointer rounded-xl border border-[#173F35]/30 bg-[#EBF5EE] px-3.5 py-1.5 text-xs font-semibold text-[#173F35] transition hover:bg-[#dceee2]"
                    >
                      {expandido
                        ? "Ocultar inscrições"
                        : `Ver inscrições (${grupo.itens.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={(e) =>
                        abrirCorrecao(
                          grupo.itens[0].pessoa,
                          e.currentTarget,
                          true,
                        )
                      }
                      className="min-h-[36px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2]"
                    >
                      Corrigir e-mail
                    </button>
                  </div>
                </div>

                {expandido && (
                  <ul className="mt-3 ml-4 space-y-2 border-l border-[#D7CBB8] pl-5 sm:ml-6">
                    {grupo.itens.map(({ pessoa, estado }) => {
                      const info = formatarEstadoEntrega(estado);
                      return (
                        <li
                          key={pessoa.id}
                          className="relative flex flex-wrap items-center justify-between gap-2 py-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute -left-5 top-4 h-px w-4 bg-[#D7CBB8]"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#1E2420]">
                              {pessoa.nome}
                            </span>
                            <span
                              title={info.descricao}
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.classe}`}
                            >
                              {info.rotulo}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) =>
                              abrirCorrecao(pessoa, e.currentTarget, false)
                            }
                            className="min-h-[32px] cursor-pointer rounded-lg border border-[#D7CBB8] bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                          >
                            Corrigir e-mail
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Diálogo para corrigir e-mail */}
      {alvoCorrecao &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-corrigir-email"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
            onKeyDown={(e) => {
              conterFocoDialogo(e);
              if (e.key === "Escape") {
                e.preventDefault();
                fecharCorrecao();
              }
            }}
          >
            <div className="animate-pop-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-6 shadow-xl">
              <h3
                id="titulo-corrigir-email"
                className="font-serif text-2xl text-[#8B2635]"
              >
                Corrigir endereço de e-mail
              </h3>
              <p className="mt-1 text-sm text-[#525B55]">
                O par sorteado será preservado. O link anterior das inscrições
                selecionadas será revogado e um novo envio será emitido.
              </p>

              <form onSubmit={handleCorrigirEmail} className="mt-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1E2420]">
                      Inscrições com o e-mail {alvoCorrecao.email}:
                    </span>
                    {inscricoesMesmoEmail.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setIdsSelecionados(
                            inscricoesMesmoEmail.map((item) => item.id),
                          )
                        }
                        className="cursor-pointer text-xs font-semibold text-[#173F35] underline"
                      >
                        Selecionar todas
                      </button>
                    )}
                  </div>

                  <div className="mt-2 space-y-2 rounded-xl border border-[#E3D8C6] bg-[#FFF8EE] p-3">
                    {inscricoesMesmoEmail.map((item) => (
                      <label
                        key={item.id}
                        className="flex cursor-pointer items-center gap-2.5 text-sm text-[#1E2420]"
                      >
                        <input
                          type="checkbox"
                          checked={idsSelecionados.includes(item.id)}
                          onChange={() => alternarIdCorrecao(item.id)}
                          className="h-4 w-4 accent-[#173F35]"
                        />
                        <span>{item.nome}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="corrigir-novo-email"
                    className="block text-sm font-semibold text-[#1E2420]"
                  >
                    Novo endereço de e-mail
                  </label>
                  <input
                    ref={inputNovoEmailRef}
                    id="corrigir-novo-email"
                    type="email"
                    value={novoEmail}
                    onChange={(e) => setNovoEmail(e.target.value)}
                    placeholder="novo@exemplo.com"
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={fecharCorrecao}
                    disabled={processando}
                    className="min-h-[42px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-white px-4 py-2 text-sm font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={processando}
                    className="min-h-[42px] cursor-pointer rounded-xl bg-[#8B2635] px-5 py-2 text-sm font-semibold text-[#FFF8EE] hover:bg-[#701D2A] disabled:opacity-60"
                  >
                    {processando ? "Salvando..." : "Salvar e reenviar"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
