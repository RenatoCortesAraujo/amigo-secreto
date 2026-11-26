"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { carregarCaixa } from "../_lib/api";
import type { MensagemCaixa } from "../_lib/types";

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
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e6dfd3] pb-5">
        <div>
          <Link
            href={`/eventos/${eventoId}`}
            className="text-sm font-semibold text-[#1b4d3e] hover:underline"
          >
            ← Voltar ao painel do evento
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#1f2421]">
            Caixa de mensagens (desenvolvimento)
          </h1>
          <p className="mt-1 text-sm text-[#5b635e]">
            E-mails capturados localmente para testar a abertura dos links
            individuais de revelação.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void carregar()}
          disabled={carregando}
          className="min-h-[40px] cursor-pointer rounded-xl border border-[#e6dfd3] bg-white px-4 py-2 text-sm font-semibold text-[#1f2421] hover:bg-[#faf7f2] disabled:opacity-60"
        >
          Atualizar caixa
        </button>
      </header>

      {carregando ? (
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-8 text-center text-sm text-[#5b635e]">
          Carregando mensagens...
        </div>
      ) : erro ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900"
        >
          {erro}
        </div>
      ) : mensagens.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d6cec0] bg-white p-8 text-center text-sm text-[#5b635e]">
          Nenhuma mensagem capturada para este evento ainda. Confirme o sorteio
          no painel para gerar os envios.
        </div>
      ) : (
        <ul className="space-y-3">
          {mensagens.map((msg, idx) => {
            const href = normalizarHrefRevelar(msg.link);
            return (
              <li
                key={`${msg.email}-${msg.assunto}-${idx}`}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <p className="text-base font-semibold text-[#1f2421]">
                    {msg.assunto}
                  </p>
                  <p className="text-xs text-[#5b635e]">
                    Para:{" "}
                    <span className="font-medium text-[#1f2421]">
                      {msg.email}
                    </span>
                  </p>
                  <p className="break-all font-mono text-xs text-[#7c837e]">
                    {href}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopiar(href, idx)}
                    className="min-h-[40px] cursor-pointer rounded-xl border border-[#e6dfd3] bg-[#faf7f2] px-3.5 py-2 text-xs font-semibold text-[#1f2421] hover:bg-[#efe8dc]"
                  >
                    {copiadoIdx === idx ? "Copiado!" : "Copiar link"}
                  </button>
                  <a
                    href={href}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#1b4d3e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#13382d]"
                  >
                    Abrir revelação
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
