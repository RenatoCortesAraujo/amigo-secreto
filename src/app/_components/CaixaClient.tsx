"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { carregarCaixa } from "../_lib/api";
import type { MensagemCaixa } from "../_lib/types";
import AppShellAutenticado from "./AppShellAutenticado";

interface CaixaClientProps {
  eventoId: string;
}

function normalizarHrefRevelar(link: string): string {
  try {
    if (link.startsWith("http://") || link.startsWith("https://")) {
      const url = new URL(link);
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // Mantém o link original se não for URL absoluta válida.
  }
  return link;
}

export default function CaixaClient({ eventoId }: CaixaClientProps) {
  const [mensagens, setMensagens] = useState<MensagemCaixa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [copiadoIdx, setCopiadoIdx] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const dados = await carregarCaixa(eventoId);
      setMensagens(dados.mensagens);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a caixa de mensagens.",
      );
    } finally {
      setCarregando(false);
    }
  }, [eventoId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function handleCopiar(link: string, idx: number) {
    try {
      const urlCompleta =
        link.startsWith("http") || typeof window === "undefined"
          ? link
          : `${window.location.origin}${link.startsWith("/") ? "" : "/"}${link}`;
      await navigator.clipboard.writeText(urlCompleta);
      setCopiadoIdx(idx);
      setTimeout(() => setCopiadoIdx(null), 2000);
    } catch {
      // Clipboard indisponível em alguns contextos.
    }
  }

  return (
    <AppShellAutenticado modoLocal={true} ativo="evento">
      <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3D8C6] pb-5">
          <div>
            <Link
              href={`/eventos/${eventoId}`}
              className="text-sm font-semibold text-[#173F35] hover:underline"
            >
              ← Voltar ao evento
            </Link>
            <h1 className="mt-2 font-serif text-3xl text-[#8B2635]">
              Caixa de mensagens (desenvolvimento)
            </h1>
            <p className="mt-1 text-sm text-[#525B55]">
              E-mails simulados localmente para testar os envelopes individuais
              de revelação.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void carregar()}
            disabled={carregando}
            className="min-h-[40px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-4 py-2 text-sm font-semibold text-[#1E2420] hover:bg-[#F7EFE2] disabled:opacity-60"
          >
            Atualizar caixa
          </button>
        </header>

        {carregando ? (
          <div className="rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-8 text-center text-sm text-[#525B55]">
            Carregando mensagens...
          </div>
        ) : erro ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#8B2635]/30 bg-[#FCECEE] p-5 text-sm text-[#8B2635]"
          >
            {erro}
          </div>
        ) : mensagens.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C6A15B] bg-[#FFFDF9] p-8 text-center text-sm text-[#525B55]">
            Nenhuma mensagem capturada para este evento ainda. Confirme o
            sorteio no painel para gerar os envios.
          </div>
        ) : (
          <ul className="divide-y divide-[#E3D8C6] border-y border-[#E3D8C6]">
            {mensagens.map((msg, idx) => {
              const href = normalizarHrefRevelar(msg.link);
              return (
                <li
                  key={`${msg.email}-${msg.assunto}-${idx}`}
                  className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold text-[#1E2420]">
                      {msg.assunto}
                    </p>
                    <p className="text-xs text-[#525B55]">
                      Para:{" "}
                      <span className="font-medium text-[#1E2420]">
                        {msg.email}
                      </span>
                    </p>
                    <p className="break-all font-mono text-xs text-[#6B736E]">
                      {href}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopiar(href, idx)}
                      className="min-h-[40px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                    >
                      {copiadoIdx === idx ? "Copiado!" : "Copiar link"}
                    </button>
                    <a
                      href={href}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#173F35] px-4 py-2 text-xs font-semibold text-[#FFF8EE] transition hover:bg-[#102D26]"
                    >
                      Abrir envelope
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </AppShellAutenticado>
  );
}
