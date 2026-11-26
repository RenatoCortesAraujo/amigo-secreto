"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ApiError,
  authClient,
  criarEvento,
  entrarLocal,
  listarEventos,
  sairDeTudo,
} from "../_lib/api";
import type { EventoResumo } from "../_lib/types";

interface InicioClientProps {
  mostrarLoginLocal: boolean;
}

export default function InicioClient({ mostrarLoginLocal }: InicioClientProps) {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);
  const [eventos, setEventos] = useState<EventoResumo[]>([]);
  const [modoLocal, setModoLocal] = useState(false);
  const [nomeNovoEvento, setNomeNovoEvento] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const dados = await listarEventos();
      setEventos(dados.eventos);
      setModoLocal(Boolean(dados.local));
      setAutenticado(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAutenticado(false);
        setEventos([]);
      } else {
        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os eventos.",
        );
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function handleLoginGoogle() {
    setErro(null);
    setEnviando(true);
    try {
      const resposta = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
      if (resposta.error) throw new Error("Não foi possível iniciar o login com Google.");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível iniciar o login com Google.",
      );
      setEnviando(false);
    }
  }

  async function handleLoginLocal(perfil: "ana" | "rui") {
    setErro(null);
    setEnviando(true);
    try {
      await entrarLocal(perfil);
      await carregar();
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível entrar no perfil local.",
      );
    } finally {
      setEnviando(false);
    }
  }

  async function handleSair() {
    setErro(null);
    setEnviando(true);
    try {
      await sairDeTudo();
      setAutenticado(false);
      setEventos([]);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : "Erro ao encerrar a sessão.",
      );
    } finally {
      setEnviando(false);
    }
  }

  async function handleCriarEvento(e: React.FormEvent) {
    e.preventDefault();
    const nome = nomeNovoEvento.trim();
    if (!nome) {
      setErro("Informe um nome para o evento.");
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

  if (carregando) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#e6dfd3] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#e6dfd3] border-t-[#1b4d3e]" />
          <p className="text-sm font-medium text-[#5b635e]">
            Carregando seu espaço do Amigo Secreto...
          </p>
        </div>
      </main>
    );
  }

  if (!autenticado) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-10">
        <div className="mx-auto w-full max-w-lg rounded-3xl border border-[#e6dfd3] bg-white p-6 shadow-sm sm:p-10">

          <h1 className="text-3xl font-bold tracking-tight text-[#1f2421] sm:text-4xl">
            Amigo Secreto da Família
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#5b635e]">
            Cadastre adultos e dependentes na mesma caixa de e-mail, configure
            quem não pode se tirar, valide antes do sorteio e envie links
            individuais para cada participante.
          </p>

          {erro && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {erro}
            </div>
          )}

          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={handleLoginGoogle}
              disabled={enviando}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-[#1b4d3e] px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#13382d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M21.35 11.1h-9.17v2.98h5.24c-.23 1.24-.92 2.29-1.96 2.99v2.48h3.17c1.85-1.71 2.92-4.22 2.92-7.17 0-.43-.04-.86-.1-1.28Z" />
                <path d="M12.18 21.5c2.65 0 4.88-.88 6.51-2.38l-3.17-2.48c-.88.59-2 .94-3.34.94-2.57 0-4.75-1.73-5.53-4.07H3.38v2.56c1.62 3.22 4.95 5.43 8.8 5.43Z" />
                <path d="M6.65 13.51a5.88 5.88 0 0 1 0-3.77V7.18H3.38a9.89 9.89 0 0 0 0 8.89l3.27-2.56Z" />
                <path d="M12.18 5.67c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.05 2.73 14.83 1.75 12.18 1.75c-3.85 0-7.18 2.21-8.8 5.43l3.27 2.56c.78-2.34 2.96-4.07 5.53-4.07Z" />
              </svg>
              <span>Entrar com Google</span>
            </button>

            {mostrarLoginLocal && (
              <div className="mt-6 rounded-2xl border border-dashed border-[#d99b26]/60 bg-amber-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                  Acesso local de desenvolvimento
                </p>
                <p className="mt-1 text-xs text-amber-800">
                  Disponível apenas em ambiente de desenvolvimento e testes.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleLoginLocal("ana")}
                    disabled={enviando}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Entrar como Ana
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoginLocal("rui")}
                    disabled={enviando}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Entrar como Rui
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#e6dfd3] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4d3e]">
            Painel do Organizador
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1f2421] sm:text-3xl">
            Amigo Secreto da Família
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {modoLocal && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
              Modo local (e-mail simulado)
            </span>
          )}
          <button
            type="button"
            onClick={handleSair}
            disabled={enviando}
            className="cursor-pointer rounded-xl border border-[#e6dfd3] bg-white px-4 py-2 text-sm font-medium text-[#1f2421] transition hover:bg-[#f3eee5] disabled:opacity-60"
          >
            Sair
          </button>
        </div>
      </header>

      {erro && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {erro}
        </div>
      )}

      <section className="mb-8 rounded-2xl border border-[#e6dfd3] bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-[#1f2421]">
          Criar novo evento
        </h2>
        <p className="mt-1 text-sm text-[#5b635e]">
          Dê um nome para começar a cadastrar os participantes e definir as
          regras.
        </p>
        <form
          onSubmit={handleCriarEvento}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <label htmlFor="novo-evento-nome" className="sr-only">
            Nome do evento
          </label>
          <input
            id="novo-evento-nome"
            type="text"
            value={nomeNovoEvento}
            onChange={(e) => setNomeNovoEvento(e.target.value)}
            placeholder="Ex.: Natal da Família 2026"
            className="min-h-[44px] flex-1 rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-4 py-2 text-sm text-[#1f2421] placeholder:text-[#8a8f8b] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={enviando}
            className="min-h-[44px] cursor-pointer rounded-xl bg-[#1b4d3e] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#13382d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {enviando ? "Criando..." : "Criar evento"}
          </button>
        </form>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1f2421]">
            Meus eventos ({eventos.length})
          </h2>
        </div>

        {eventos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d6cec0] bg-white/70 p-8 text-center">
            <p className="text-sm font-medium text-[#5b635e]">
              Você ainda não criou nenhum evento de amigo secreto.
            </p>
            <p className="mt-1 text-xs text-[#7c837e]">
              Crie seu primeiro evento acima para cadastrar a família.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {eventos.map((evento) => (
              <li
                key={evento.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm transition hover:border-[#1b4d3e]/40"
              >
                <div>
                  <h3 className="text-base font-semibold text-[#1f2421]">
                    {evento.nome}
                  </h3>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/eventos/${evento.id}`}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#1b4d3e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#13382d]"
                  >
                    Abrir evento
                  </Link>
                  {modoLocal && (
                    <Link
                      href={`/eventos/${evento.id}/caixa`}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#e6dfd3] bg-[#faf7f2] px-3 py-2 text-xs font-semibold text-[#1f2421] transition hover:bg-[#f0e9dc]"
                    >
                      Caixa (dev)
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
