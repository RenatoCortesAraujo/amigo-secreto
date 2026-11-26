"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sairDeTudo } from "../_lib/api";
import MarcaEnvelope from "./MarcaEnvelope";

interface AppShellAutenticadoProps {
  organizador?: string;
  modoLocal?: boolean;
  ativo?: "eventos" | "evento";
  children: React.ReactNode;
}

export default function AppShellAutenticado({
  organizador = "Organizador",
  modoLocal = false,
  ativo = "eventos",
  children,
}: AppShellAutenticadoProps) {
  const router = useRouter();
  const [menuContaAberto, setMenuContaAberto] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const inicial = (organizador.trim()[0] || "O").toUpperCase();

  async function handleSair() {
    setSaindo(true);
    try {
      await sairDeTudo();
      router.push("/login");
      router.refresh();
    } finally {
      setSaindo(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF8EE] lg:flex">
      {/* Barra superior no celular/tablet */}
      <header className="sticky top-0 z-30 border-b border-[#102D26] bg-[#173F35] text-[#FFF8EE] lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 rounded-lg text-[#FFF8EE]"
          >
            <MarcaEnvelope className="h-6 w-8 shrink-0" />
            <span className="truncate font-serif text-base">
              Amigo Secreto da Família
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/eventos"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                ativo === "eventos"
                  ? "bg-white/15 text-white"
                  : "text-[#FFF8EE]/85 hover:bg-white/10"
              }`}
            >
              Meus eventos
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuContaAberto((v) => !v)}
                aria-expanded={menuContaAberto}
                aria-haspopup="menu"
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[#C6A15B]/50 bg-[#102D26] px-2.5 py-1 text-xs font-medium text-[#FFF8EE]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFF8EE] text-[11px] font-bold text-[#173F35]">
                  {inicial}
                </span>
                <span className="max-w-[80px] truncate">{organizador}</span>
              </button>

              {menuContaAberto && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 rounded-xl border border-[#E3D8C6] bg-[#FFFDF9] p-1.5 text-[#1E2420] shadow-lg"
                >
                  <div className="border-b border-[#E3D8C6] px-3 py-2 text-xs text-[#525B55]">
                    Conectado como{" "}
                    <strong className="text-[#1E2420]">{organizador}</strong>
                    {modoLocal && (
                      <span className="mt-1 block text-[11px] text-[#6B4A10]">
                        Modo local (e-mail simulado)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSair}
                    disabled={saindo}
                    className="mt-1 w-full cursor-pointer rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#8B2635] transition hover:bg-[#FCECEE] disabled:opacity-60"
                  >
                    {saindo ? "Saindo..." : "Sair da conta"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navegação lateral compacta em desktop largo */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:justify-between lg:bg-[#173F35] lg:text-[#FFF8EE]">
        <div className="p-5">
          <Link
            href="/"
            className="flex flex-col items-center gap-2.5 rounded-xl px-2 py-2 text-center transition hover:bg-white/5"
          >
            <MarcaEnvelope className="h-10 w-12" />
            <span className="font-serif text-lg leading-snug text-[#FFF8EE]">
              Amigo Secreto da Família
            </span>
          </Link>

          <hr className="my-5 border-[#FFF8EE]/15" />

          <nav aria-label="Menu do organizador" className="space-y-1.5">
            <Link
              href="/eventos"
              className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                ativo === "eventos"
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-[#FFF8EE]/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#C6A15B]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="4" width="18" height="17" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              <span>Meus eventos</span>
            </Link>
          </nav>
        </div>

        <div className="border-t border-[#FFF8EE]/15 p-4">
          {modoLocal && (
            <div className="mb-3 rounded-lg border border-[#C6A15B]/40 bg-[#102D26] px-3 py-1.5 text-[11px] font-medium text-[#F5DFB5]">
              Ambiente local (e-mail simulado)
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF8EE] text-sm font-bold text-[#173F35]">
                {inicial}
              </span>
              <span className="truncate text-sm font-medium text-[#FFF8EE]">
                {organizador}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSair}
              disabled={saindo}
              className="shrink-0 cursor-pointer rounded-lg border border-[#FFF8EE]/25 px-2.5 py-1 text-xs font-medium text-[#FFF8EE]/90 transition hover:bg-white/10 hover:text-white disabled:opacity-60"
            >
              {saindo ? "..." : "Sair"}
            </button>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
