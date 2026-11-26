"use client";

import Link from "next/link";
import MarcaEnvelope from "./MarcaEnvelope";

interface CabecalhoPublicoProps {
  autenticado?: boolean | null;
  organizador?: string | null;
  mostrarAcoes?: boolean;
}

export default function CabecalhoPublico({
  autenticado = false,
  organizador = null,
  mostrarAcoes = true,
}: CabecalhoPublicoProps) {
  return (
    <header className="border-b border-[#102D26] bg-[#173F35] text-[#FFF8EE]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg py-0.5 text-[#FFF8EE] transition hover:opacity-90"
        >
          <MarcaEnvelope className="h-7 w-9 shrink-0" />
          <span className="truncate font-serif text-lg tracking-tight sm:text-xl">
            Amigo Secreto da Família
          </span>
        </Link>

        {mostrarAcoes && (
          <nav
            aria-label="Navegação principal"
            className="flex shrink-0 items-center gap-2 sm:gap-4"
          >
            <Link
              href={autenticado ? "/eventos" : "/login?next=%2Feventos"}
              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#FFF8EE]/90 transition hover:bg-white/10 hover:text-white"
            >
              Meus eventos
            </Link>

            {autenticado ? (
              <Link
                href="/eventos"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#C6A15B]/50 bg-[#102D26] px-3 py-1.5 text-sm font-medium text-[#FFF8EE] transition hover:border-[#C6A15B]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFF8EE] text-xs font-bold text-[#173F35]">
                  {(organizador?.trim()?.[0] ?? "O").toUpperCase()}
                </span>
                <span className="hidden sm:inline">
                  {organizador || "Minha conta"}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#FFF8EE]/30 px-3.5 py-1.5 text-sm font-semibold text-[#FFF8EE] transition hover:bg-white/10"
              >
                Entrar
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
