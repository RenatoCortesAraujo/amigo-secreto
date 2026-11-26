"use client";

import { useEffect, useState } from "react";
import { consultarEnvelope, revelarResultado } from "../_lib/api";
import type { EnvelopeResponse, RevelarResponse } from "../_lib/types";
import CabecalhoPublico from "./CabecalhoPublico";

export default function RevelarClient() {
  const [estado, setEstado] = useState<
    "carregando" | "envelope" | "revelando" | "revelado" | "erro" | "sem_token"
  >("carregando");
  const [tokenAtual, setTokenAtual] = useState<string>("");
  const [envelopeInfo, setEnvelopeInfo] = useState<EnvelopeResponse | null>(
    null,
  );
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
          setTokenAtual("");
          setEnvelopeInfo(null);
          setResultado(null);
          setEstado("sem_token");
        }
        return;
      }

      setTokenAtual(hash);
      setResultado(null);
      setOculto(false);
      setEstado("carregando");
      setErro(null);
      try {
        const dados = await consultarEnvelope(hash);
        if (ativo && atual === consulta) {
          setEnvelopeInfo(dados);
          setEstado("envelope");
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

  async function handleRevelar() {
    if (!tokenAtual) return;
    setErro(null);
    setEstado("revelando");
    try {
      const dados = await revelarResultado(tokenAtual);
      setResultado(dados);
      setEstado("revelado");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Este link não é válido ou foi revogado.",
      );
      setEstado("erro");
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF8EE]">
      <CabecalhoPublico mostrarAcoes={false} />

      <main className="mx-auto flex min-h-[calc(100vh-64px)] max-w-lg flex-col justify-center px-4 py-8 sm:py-12">
        <div className="animate-pop-in rounded-3xl border border-[#E3D8C6] bg-[#FFFDF9] p-6 text-center shadow-md sm:p-8">
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-[#C6A15B]/60 bg-[#FDF3DF] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#6B4A10]">
            Envelope individual
          </div>

          {estado === "carregando" && (
            <div className="py-10">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#E3D8C6] border-t-[#8B2635]" />
              <p className="text-base font-medium text-[#525B55]">
                Conferindo o envelope...
              </p>
            </div>
          )}

          {estado === "sem_token" && (
            <div className="space-y-3 py-4">
              <h1 className="font-serif text-2xl text-[#8B2635]">
                Link de revelação incompleto
              </h1>
              <p className="text-sm leading-relaxed text-[#525B55]">
                Não encontramos o código secreto neste endereço. Abra o link
                completo enviado no seu e-mail ou peça um novo envio ao
                organizador.
              </p>
            </div>
          )}

          {estado === "erro" && (
            <div className="space-y-3 py-4" role="alert">
              <h1 className="font-serif text-2xl text-[#8B2635]">
                Não foi possível abrir o resultado
              </h1>
              <p className="text-sm leading-relaxed text-[#525B55]">
                {erro ??
                  "Este link pode ter expirado ou sido substituído por um novo envio."}
              </p>
              <p className="text-xs text-[#6B736E]">
                Se o organizador corrigiu o e-mail recentemente, utilize a
                mensagem mais recente.
              </p>
            </div>
          )}

          {(estado === "envelope" || estado === "revelando") &&
            envelopeInfo && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#173F35]">
                    {envelopeInfo.evento}
                  </p>
                  <h1 className="mt-1.5 font-serif text-3xl text-[#8B2635]">
                    Para {envelopeInfo.doador}
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#525B55]">
                    Este envelope pertence a{" "}
                    <strong className="text-[#1E2420]">
                      {envelopeInfo.doador}
                    </strong>
                    . Confira o nome antes de abrir para manter os outros
                    resultados em segredo.
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#E3D8C6] bg-[#173F35] shadow-sm">
                  <img
                    src="/envelope.webp"
                    alt={`Envelope lacrado de ${envelopeInfo.doador}`}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleRevelar}
                  disabled={estado === "revelando"}
                  className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[#8B2635] px-6 py-3 text-base font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {estado === "revelando"
                    ? "Abrindo envelope..."
                    : "Revelar meu amigo secreto"}
                </button>
              </div>
            )}

          {estado === "revelado" && resultado && (
            <div className="animate-reveal-card space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#173F35]">
                  {resultado.evento}
                </p>
                <h1 className="mt-1 font-serif text-3xl text-[#8B2635]">
                  Olá, {resultado.doador}!
                </h1>
                <p className="mt-1 text-sm text-[#525B55]">
                  Você tirou no amigo secreto:
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#C6A15B] bg-[#173F35] px-5 py-8 text-[#FFF8EE] shadow-inner">
                {oculto ? (
                  <p className="text-base font-medium text-[#FFF8EE]/85">
                    Resultado ocultado para sua privacidade
                  </p>
                ) : (
                  <p
                    data-testid="nome-recebedor"
                    className="font-serif text-4xl tracking-tight text-white"
                  >
                    {resultado.recebedor}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setOculto((prev) => !prev)}
                className="min-h-[48px] w-full cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-4 py-3 text-sm font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2]"
              >
                {oculto ? "Mostrar resultado novamente" : "Ocultar resultado"}
              </button>

              <p className="text-xs text-[#525B55]">
                Guarde segredo! Este link é individual para {resultado.doador}.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
