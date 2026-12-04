"use client";

import { useEffect, useState, type FormEvent } from "react";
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
  googleConfigurado: boolean;
  destinoPosLogin: string;
  cadastroInicial: boolean;
}

export default function LoginClient({
  mostrarLoginLocal,
  googleConfigurado,
  destinoPosLogin,
  cadastroInicial,
}: LoginClientProps) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [cadastro, setCadastro] = useState(cadastroInicial);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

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
        throw new Error(
          resposta.error.message || "Não foi possível iniciar o login com Google.",
        );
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

  async function handleAutenticacao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setEnviando(true);

    try {
      const credenciais = {
        email: email.trim(),
        password: senha,
        callbackURL: destinoPosLogin,
      };
      const resposta = cadastro
        ? await authClient.signUp.email({
            ...credenciais,
            name: nome.trim(),
          })
        : await authClient.signIn.email(credenciais);

      if (resposta.error) {
        throw new Error(
          resposta.error.message || "Não foi possível acessar sua conta.",
        );
      }

      router.replace(destinoPosLogin);
      router.refresh();
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : cadastro
            ? "Não foi possível criar sua conta. Confira os dados e tente novamente."
            : "Não foi possível entrar. Confira seu email e senha.",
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
              {cadastro
                ? "Criar conta de organizador"
                : "Entrar como organizador"}
            </h1>

            <div
              aria-hidden="true"
              className="mt-4 h-[3px] w-12 rounded-full bg-[#C6A15B]"
            />

            <p className="mt-4 text-base leading-relaxed text-[#3B433E]">
              {cadastro
                ? "Crie sua conta para organizar os amigos secretos da sua família."
                : "Acesse sua conta para criar, organizar e acompanhar os amigos secretos da sua família."}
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
              <form onSubmit={handleAutenticacao} className="space-y-4">
                {cadastro && (
                  <label className="block space-y-1.5 text-sm font-semibold text-[#173F35]">
                    <span>Nome</span>
                    <input
                      type="text"
                      name="name"
                      autoComplete="name"
                      required
                      maxLength={120}
                      value={nome}
                      onChange={(event) => setNome(event.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-4 font-normal text-[#1E2420] outline-none focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/20"
                    />
                  </label>
                )}
                <label className="block space-y-1.5 text-sm font-semibold text-[#173F35]">
                  <span>Email</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-4 font-normal text-[#1E2420] outline-none focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/20"
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-semibold text-[#173F35]">
                  <span>Senha</span>
                  <input
                    type="password"
                    name="password"
                    autoComplete={cadastro ? "new-password" : "current-password"}
                    required
                    minLength={cadastro ? 8 : undefined}
                    maxLength={128}
                    value={senha}
                    onChange={(event) => setSenha(event.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-4 font-normal text-[#1E2420] outline-none focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/20"
                  />
                  {cadastro && (
                    <span className="block text-xs font-normal text-[#525B55]">
                      Use pelo menos 8 caracteres.
                    </span>
                  )}
                </label>
                <button
                  type="submit"
                  disabled={enviando}
                  className="flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#173F35] px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#245849] disabled:cursor-wait disabled:opacity-60"
                >
                  {enviando
                    ? cadastro
                      ? "Criando conta..."
                      : "Entrando..."
                    : cadastro
                      ? "Criar conta"
                      : "Entrar com email"}
                </button>
              </form>

              <p className="text-center text-sm text-[#3B433E]">
                {cadastro ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
                <Link
                  href={cadastro ? "/login" : "/cadastro"}
                  className="font-semibold text-[#8B2635] underline underline-offset-2"
                >
                  {cadastro ? "Entrar" : "Criar conta"}
                </Link>
              </p>

              {googleConfigurado && (
                <>
                  <div className="flex items-center gap-3 py-1 text-xs text-[#6A716D]">
                    <span className="h-px flex-1 bg-[#E3D8C6]" />
                    <span>ou</span>
                    <span className="h-px flex-1 bg-[#E3D8C6]" />
                  </div>
                  <button
                    type="button"
                    onClick={handleLoginGoogle}
                    disabled={enviando}
                    className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-5 py-3 text-base font-semibold text-[#1E2420] shadow-sm transition hover:border-[#C6A15B] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>Continuar com Google</span>
                  </button>
                </>
              )}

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
