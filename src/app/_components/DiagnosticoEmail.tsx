"use client";
import { useState } from "react";
import { mensagensErro } from "../_lib/erros-email.mjs";

export default function DiagnosticoEmail() {
  const [verificando, setVerificando] = useState(false);
  const [aviso, setAviso] = useState("");
  async function verificar() {
    setVerificando(true);
    try {
      const response = await fetch("/api/email-diagnostico");
      const dados = await response.json();
      if (!response.ok)
        throw Error(dados.erro || "Não foi possível verificar.");
      const codigos = [
        ...dados.configuracao,
        ...Object.keys(dados.envelopes).filter((c) => c !== "ENVELOPE_OK"),
      ];
      setAviso(
        codigos.length
          ? [...new Set(codigos)]
              .map(
                (c) =>
                  mensagensErro[String(c)] ||
                  "Verifique os registros do servidor.",
              )
              .join(" ")
          : `Configuração conferida. ${dados.envelopes.ENVELOPE_OK || 0} envelope(s) pendente(s) podem ser abertos. O envio pelo serviço ainda precisa ser testado.`,
      );
    } catch (erro) {
      setAviso(
        erro instanceof Error ? erro.message : "Não foi possível verificar.",
      );
    } finally {
      setVerificando(false);
    }
  }
  return (
    <div className="mt-3 text-sm">
      <button
        type="button"
        disabled={verificando}
        onClick={verificar}
        className="cursor-pointer underline disabled:opacity-60"
      >
        {verificando ? "Verificando…" : "Verificar sem enviar e-mails"}
      </button>
      {aviso && (
        <p role="status" className="mt-2">
          {aviso}
        </p>
      )}
    </div>
  );
}
