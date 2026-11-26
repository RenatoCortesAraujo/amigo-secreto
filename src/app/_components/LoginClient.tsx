"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ApiError,
  authClient,
  entrarLocal,
  listarEventos,
} from "../_lib/api";
import CabecalhoPublico from "./CabecalhoPublico";

interface LoginClientProps {
  mostrarLoginLocal: boolean;
  destinoPosLogin: string;
}

export default function LoginClient({
  mostrarLoginLocal,
  destinoPosLogin,
}: LoginClientProps) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listarEventos()
      .then(() => {
        if (ativo) {
          router.replace(destinoPosLogin);
        }
      })
      .catch((err) => {
        if (!ativo) return;
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
      });
    return () => {
      ativo = false;
    };
  }, [destinoPosLogin, router]);

  async function handleLoginGoogle() {
    setErro(null);
    setEnviando(true);
    try {
      const resposta = await authClient.signIn.social({
        provider: "google",
        callbackURL: destinoPosLogin,
      });
      if (resposta.error) {
        throw new Error("Não foi possível iniciar o login com Google.");
      }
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
      router.push(destinoPosLogin);
      router.refresh();
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível entrar no perfil de teste.",
      );
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF8EE]">
      <CabecalhoPublico mostrarAcoes={false} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Formulário primeiro no celular para manter ação na primeira dobra */}
          <section className="order-1 lg:order-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#173F35] hover:underline"
            >
              ← Voltar para o início
            </Link>

            <h1 className="mt-4 font-serif text-4xl leading-[1.08] text-[#8B2635] sm:text-5xl">
              Entrar como organizador
            </h1>

            <div
              aria-hidden="true"
              className="mt-4 h-[3px] w-12 rounded-full bg-[#C6A15B]"
            />

            <p className="mt-4 text-base leading-relaxed text-[#3B433E]">
              Acesse sua conta para criar, organizar e acompanhar os amigos
              secretos da sua família.
            </p>

            {erro && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-3 text-sm text-[#8B2635]"
              >
                {erro}
              </div>
            )}

            <div className="mt-7 space-y-4">
              <button
                type="button"
                onClick={handleLoginGoogle}
                disabled={enviando}
                className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-5 py-3 text-base font-semibold text-[#1E2420] shadow-sm transition hover:border-[#C6A15B] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                  />
                </svg>
                <span>
                  {enviando ? "Conectando..." : "Continuar com Google"}
                </span>
              </button>

              {mostrarLoginLocal && (
                <details className="rounded-xl border border-[#E3D8C6] bg-[#FFFDF9] p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-[#173F35]">
                    <span>Acesso de teste</span>
                    <span aria-hidden="true" className="text-xs text-[#525B55]">
                      ▾
                    </span>
                  </summary>
                  <p className="mt-2 text-xs text-[#525B55]">
                    Disponível apenas em ambiente de desenvolvimento e testes.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleLoginLocal("ana")}
                      disabled={enviando}
                      className="min-h-[42px] cursor-pointer rounded-xl border border-[#C6A15B] bg-[#FFF8EE] px-4 py-2 text-sm font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Entrar como Ana
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoginLocal("rui")}
                      disabled={enviando}
                      className="min-h-[42px] cursor-pointer rounded-xl border border-[#C6A15B] bg-[#FFF8EE] px-4 py-2 text-sm font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Entrar como Rui
                    </button>
                  </div>
                </details>
              )}

              <p className="text-xs leading-relaxed text-[#525B55]">
                Participantes convidados não precisam entrar aqui: basta abrir o
                link individual enviado para o e-mail cadastrado.
              </p>
            </div>
          </section>

          {/* Fotografia do envelope */}
          <div className="order-2 overflow-hidden rounded-2xl border border-[#E3D8C6] bg-[#173F35] shadow-md lg:order-1">
            <img
              src="/envelope.webp"
              alt="Envelope creme fechado com fita de veludo bordô e selo dourado"
              className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
