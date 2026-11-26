"use client";

import {
  agruparPorEmail,
  descreverDiagnostico,
  descreverRegra,
  resumirRegrasAutomaticas,
  type ResultadoPreview,
} from "../_lib/regras-texto";
import type { Diagnostico, Pessoa, Regra } from "../_lib/types";

interface RevisaoConfirmacaoProps {
  pessoas: Pessoa[];
  regras: Regra[];
  previewLocal: ResultadoPreview;
  diagnosticoServidor: Diagnostico | null;
  alteracoesPendentes: boolean;
  aceitePreferencias: boolean;
  onAceiteChange: (aceite: boolean) => void;
  onSalvar: () => void;
  onConfirmar: () => void;
  salvando: boolean;
  confirmando: boolean;
}

export default function RevisaoConfirmacao({
  pessoas,
  regras,
  previewLocal,
  diagnosticoServidor,
  alteracoesPendentes,
  aceitePreferencias,
  onAceiteChange,
  onSalvar,
  onConfirmar,
  salvando,
  confirmando,
}: RevisaoConfirmacaoProps) {
  const participantes = pessoas.filter((p) => p.participa);
  const gruposEmail = agruparPorEmail(participantes);
  const automaticas = resumirRegrasAutomaticas(pessoas, regras);

  const diagnosticoAtivo: Diagnostico | null =
    previewLocal.tipo === "diagnostico"
      ? alteracoesPendentes
        ? previewLocal.diagnostico
        : (diagnosticoServidor ?? previewLocal.diagnostico)
      : null;

  const infoDiagnostico = descreverDiagnostico(diagnosticoAtivo, pessoas);
  const precisaAceite =
    diagnosticoAtivo?.estado === "revisar_preferencias";
  const podeConfirmar =
    previewLocal.tipo === "diagnostico" &&
    diagnosticoAtivo !== null &&
    diagnosticoAtivo.estado !== "impossivel" &&
    (!precisaAceite || (!alteracoesPendentes && aceitePreferencias)) &&
    !salvando &&
    !confirmando;

  return (
    <div className="space-y-6">
      {previewLocal.tipo === "erro_cadastro" ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900"
        >
          <h2 className="text-base font-semibold">
            Corrija o cadastro antes de validar
          </h2>
          <p className="mt-1 text-sm">{previewLocal.mensagem}</p>
        </div>
      ) : (
        <section
          className={`rounded-2xl border p-5 sm:p-6 ${
            infoDiagnostico.tom === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : infoDiagnostico.tom === "aviso"
                ? "border-amber-200 bg-amber-50 text-amber-950"
                : "border-red-200 bg-red-50 text-red-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">
              Diagnóstico do sorteio
              {alteracoesPendentes ? " (prévia local — salve para gravar)" : ""}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold">{infoDiagnostico.titulo}</h2>
          <p className="mt-1 text-sm leading-relaxed opacity-90">
            {infoDiagnostico.detalhe}
          </p>

          {precisaAceite && (
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-300 bg-white/80 p-3.5 text-sm font-medium text-amber-950">
              <input
                type="checkbox"
                disabled={alteracoesPendentes}
                checked={aceitePreferencias}
                onChange={(e) => onAceiteChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1b4d3e]"
              />
              <span>
                {alteracoesPendentes && "Salve o rascunho para aceitar esta versão. "}
                Aceito liberar o sorteio sabendo que pelo menos{" "}
                {diagnosticoAtivo.minimoDeParesIndesejados}{" "}
                {diagnosticoAtivo.minimoDeParesIndesejados === 1
                  ? "preferência precisará"
                  : "preferências precisarão"}{" "}
                ceder.
              </span>
            </label>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold text-[#1f2421]">
          Regras e proteções em frases legíveis
        </h3>

        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-[#1f2421]">
          <li>
            Cada participante presenteia uma pessoa, recebe de uma pessoa e não
            pode tirar a si mesmo.
          </li>
          {automaticas.responsaveis.map((frase) => (
            <li key={frase}>{frase}</li>
          ))}
          {automaticas.nucleos.map((frase) => (
            <li key={frase}>{frase}</li>
          ))}
          {regras.map((regra, idx) => (
            <li key={`${regra.de}-${regra.para}-${idx}`}>
              {descreverRegra(regra, pessoas)}
            </li>
          ))}
        </ul>

        {automaticas.sobreposicoes.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <p className="font-semibold">Observações de prioridade:</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {automaticas.sobreposicoes.map((obs) => (
                <li key={obs}>{obs}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold text-[#1f2421]">
          Resumo de envio ({participantes.length}{" "}
          {participantes.length === 1 ? "participante" : "participantes"} em{" "}
          {gruposEmail.length}{" "}
          {gruposEmail.length === 1 ? "e-mail" : "e-mails"})
        </h3>
        {gruposEmail.length === 0 ? (
          <p className="mt-2 text-sm text-[#5b635e]">
            Nenhum participante inscrito no sorteio.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {gruposEmail.map((g) => (
              <li
                key={g.email}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eee7db] bg-[#faf7f2] px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-[#1f2421]">{g.email}</span>
                <span className="text-xs text-[#5b635e]">
                  Recebe {g.participantes.length}{" "}
                  {g.participantes.length === 1 ? "link" : "links"}:{" "}
                  {g.participantes.map((p) => p.nome).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={onSalvar}
          disabled={salvando || confirmando || previewLocal.tipo === "erro_cadastro"}
          className="min-h-[46px] cursor-pointer rounded-xl border border-[#d6cec0] bg-white px-5 py-2.5 text-sm font-semibold text-[#1f2421] transition hover:bg-[#f3eee5] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {salvando ? "Salvando..." : "Salvar rascunho"}
        </button>
        <button
          type="button"
          onClick={onConfirmar}
          disabled={!podeConfirmar}
          className="min-h-[46px] cursor-pointer rounded-xl bg-[#c2412d] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a13322] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {confirmando
            ? "Confirmando e enviando..."
            : "Confirmar sorteio e enviar"}
        </button>
      </div>
    </div>
  );
}
