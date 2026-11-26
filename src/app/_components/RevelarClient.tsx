"use client";

import { useEffect, useState } from "react";
import { revelarResultado } from "../_lib/api";
import type { RevelarResponse } from "../_lib/types";

export default function RevelarClient() {
  const [estado, setEstado] = useState<
    "carregando" | "revelado" | "erro" | "sem_token"
  >("carregando");
  const [resultado, setResultado] = useState<RevelarResponse | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [oculto, setOculto] = useState(false);

  useEffect(() => {
    let ativo = true;
    let consulta = 0;

    async function consultar() {
      const atual = ++consulta;
      const hash = window.location.hash.replace(/^#/, "").trim();
      if (!hash) {
        if (ativo && atual === consulta) {
          setEstado("sem_token");
        }
        return;
      }

      setEstado("carregando");
      setErro(null);
      try {
        const dados = await revelarResultado(hash);
        if (ativo && atual === consulta) {
          setResultado(dados);
          setEstado("revelado");
        }
      } catch (err) {
        if (ativo && atual === consulta) {
          setErro(
            err instanceof Error
              ? err.message
              : "Este link não é válido ou foi revogado.",
          );
          setEstado("erro");
        }
      }
    }

    void consultar();

    function onHashChange() {
      void consultar();
    }
    window.addEventListener("hashchange", onHashChange);
    return () => {
      ativo = false;
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <div className="animate-pop-in rounded-3xl border border-[#e6dfd3] bg-white p-6 text-center shadow-md sm:p-8">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-[#c2412d]/20 bg-[#c2412d]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#c2412d]">
          Amigo Secreto
        </div>

        {estado === "carregando" && (
          <div className="py-8">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#e6dfd3] border-t-[#c2412d]" />
            <p className="text-base font-medium text-[#5b635e]">
              Abrindo seu resultado...
            </p>
          </div>
        )}

        {estado === "sem_token" && (
          <div className="space-y-3 py-4">
            <h1 className="text-xl font-bold text-[#1f2421]">
              Link de revelação incompleto
            </h1>
            <p className="text-sm leading-relaxed text-[#5b635e]">
              Não encontramos o código secreto neste endereço. Abra o link
              completo enviado no seu e-mail ou peça um novo envio ao
              organizador.
            </p>
          </div>
        )}

        {estado === "erro" && (
          <div className="space-y-3 py-4" role="alert">
            <h1 className="text-xl font-bold text-[#c2412d]">
              Não foi possível abrir o resultado
            </h1>
            <p className="text-sm leading-relaxed text-[#5b635e]">
              {erro ??
                "Este link pode ter expirado ou sido substituído por um novo envio."}
            </p>
            <p className="text-xs text-[#7c837e]">
              Se o organizador corrigiu seu e-mail recentemente, utilize a
              mensagem mais recente.
            </p>
          </div>
        )}

        {estado === "revelado" && resultado && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5b635e]">
                {resultado.evento}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-[#1f2421]">
                Olá, {resultado.doador}!
              </h1>
              <p className="mt-1 text-sm text-[#5b635e]">
                Você tirou no amigo secreto:
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#1b4d3e]/20 bg-[#1b4d3e] px-5 py-7 text-white shadow-inner">
              {oculto ? (
                <p className="text-base font-medium text-white/80">
                  Resultado ocultado para sua privacidade
                </p>
              ) : (
                <p
                  data-testid="nome-recebedor"
                  className="text-3xl font-extrabold tracking-tight sm:text-4xl"
                >
                  {resultado.recebedor}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOculto((prev) => !prev)}
              className="min-h-[48px] w-full cursor-pointer rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-4 py-3 text-sm font-semibold text-[#1f2421] transition hover:bg-[#efe8dc]"
            >
              {oculto ? "Mostrar resultado novamente" : "Ocultar resultado"}
            </button>

            <p className="text-xs text-[#7c837e]">
              Guarde segredo! Este link é individual para {resultado.doador}.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
