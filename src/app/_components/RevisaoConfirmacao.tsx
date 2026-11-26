"use client";

import {
  agruparPorEmail,
  descreverDiagnostico,
  descreverRegra,
  resumirRegrasAutomaticas,
  type ResultadoPreview,
} from "../_lib/regras-texto";
import { emailValido, type Diagnostico, type Pessoa, type Regra } from "../_lib/types";

interface RevisaoConfirmacaoProps {
  pessoas: Pessoa[];
  regras: Regra[];
  previewLocal: ResultadoPreview;
  diagnosticoServidor: Diagnostico | null;
  alteracoesPendentes: boolean;
  aceitePreferencias: boolean;
  onAceiteChange: (aceite: boolean) => void;
  onIrParaPessoas: () => void;
  onIrParaRegras: () => void;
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
  onIrParaPessoas,
  onIrParaRegras,
  onSalvar,
  onConfirmar,
  salvando,
  confirmando,
}: RevisaoConfirmacaoProps) {
  const participantes = pessoas.filter((p) => p.participa);
  const responsaveisApenas = pessoas.filter((p) => !p.participa);
  const gruposEmail = agruparPorEmail(participantes);
  const gruposValidos = gruposEmail.filter((g) => !g.pendente);
  const participantesSemEmail = participantes.filter(
    (p) => !emailValido(p.email),
  );
  const automaticas = resumirRegrasAutomaticas(pessoas, regras);

  const diagnosticoAtivo: Diagnostico | null =
    previewLocal.tipo === "diagnostico"
      ? alteracoesPendentes
        ? previewLocal.diagnostico
        : (diagnosticoServidor ?? previewLocal.diagnostico)
      : null;

  const infoDiagnostico = descreverDiagnostico(diagnosticoAtivo, pessoas);
  const precisaAceite = diagnosticoAtivo?.estado === "revisar_preferencias";
  const temContatosPendentes = participantesSemEmail.length > 0;

  const podeConfirmar =
    previewLocal.tipo === "diagnostico" &&
    diagnosticoAtivo !== null &&
    diagnosticoAtivo.estado !== "impossivel" &&
    !temContatosPendentes &&
    (!precisaAceite || (!alteracoesPendentes && aceitePreferencias)) &&
    !salvando &&
    !confirmando;

  return (
    <div className="space-y-6">
      {/* Estado do validador */}
      {previewLocal.tipo === "erro_cadastro" ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#8B2635]/30 border-l-4 border-l-[#8B2635] bg-[#FCECEE] p-5 text-[#8B2635]"
        >
          <h2 className="font-serif text-xl">
            Revise os participantes antes de sortear
          </h2>
          <p className="mt-1 text-sm">{previewLocal.mensagem}</p>
          <button
            type="button"
            onClick={onIrParaPessoas}
            className="mt-3 min-h-[38px] cursor-pointer rounded-lg border border-[#8B2635]/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#8B2635] hover:bg-[#FFF8EE]"
          >
            Corrigir em Pessoas
          </button>
        </div>
      ) : (
        <section
          className={`rounded-2xl border border-[#E3D8C6] border-l-4 p-5 sm:p-6 ${
            infoDiagnostico.tom === "ok"
              ? "border-l-[#173F35] bg-[#EBF5EE] text-[#173F35]"
              : "border-l-[#C6A15B] bg-[#FDF3DF] text-[#1E2420]"
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-wider opacity-80">
            Diagnóstico do sorteio
            {alteracoesPendentes ? " (prévia local — salve para gravar)" : ""}
          </p>
          <h2
            className={`mt-1.5 font-serif text-2xl ${
              infoDiagnostico.tom === "ok" ? "text-[#173F35]" : "text-[#8B2635]"
            }`}
          >
            {infoDiagnostico.titulo}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#3B433E]">
            {infoDiagnostico.detalhe}
          </p>
          {infoDiagnostico.envolvidos && (
            <p className="mt-2 text-xs font-medium text-[#525B55]">
              {infoDiagnostico.envolvidos}
            </p>
          )}

          {diagnosticoAtivo?.estado === "impossivel" && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onIrParaPessoas}
                className="min-h-[38px] cursor-pointer rounded-xl bg-[#8B2635] px-4 py-1.5 text-xs font-semibold text-[#FFF8EE] hover:bg-[#701D2A]"
              >
                Ajustar participantes
              </button>
              <button
                type="button"
                onClick={onIrParaRegras}
                className="min-h-[38px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-white px-4 py-1.5 text-xs font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
              >
                Revisar regras
              </button>
            </div>
          )}

          {precisaAceite && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onIrParaRegras}
                  className="min-h-[36px] cursor-pointer rounded-lg border border-[#D7CBB8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E2420] hover:bg-[#F7EFE2]"
                >
                  Revisar preferências em Regras
                </button>
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#C6A15B] bg-white/90 p-3.5 text-sm font-medium text-[#1E2420]">
                <input
                  type="checkbox"
                  disabled={alteracoesPendentes}
                  checked={aceitePreferencias}
                  onChange={(e) => onAceiteChange(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#173F35]"
                />
                <span>
                  {alteracoesPendentes &&
                    "Salve o rascunho para habilitar o aceite desta versão. "}
                  Aceito confirmar o sorteio sabendo que pelo menos{" "}
                  {diagnosticoAtivo.minimoDeParesIndesejados}{" "}
                  {diagnosticoAtivo.minimoDeParesIndesejados === 1
                    ? "preferência precisará"
                    : "preferências precisarão"}{" "}
                  ceder.
                </span>
              </label>
            </div>
          )}
        </section>
      )}

      {/* Prontidão dos contatos (separada da viabilidade das regras) */}
      <section
        aria-labelledby="titulo-prontidao-contatos"
        className="rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3
              id="titulo-prontidao-contatos"
              className="font-serif text-xl text-[#1E2420]"
            >
              Prontidão dos contatos para envio
            </h3>
            <p className="mt-0.5 text-sm text-[#525B55]">
              {participantes.length}{" "}
              {participantes.length === 1 ? "participante" : "participantes"} em{" "}
              {gruposValidos.length}{" "}
              {gruposValidos.length === 1
                ? "endereço de e-mail"
                : "endereços de e-mail"}
              {responsaveisApenas.length > 0
                ? ` · ${responsaveisApenas.length} responsável fora do sorteio`
                : ""}
            </p>
          </div>

          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              temContatosPendentes
                ? "border-[#C6A15B]/70 bg-[#FDF3DF] text-[#6B4A10]"
                : "border-[#173F35]/20 bg-[#EBF5EE] text-[#173F35]"
            }`}
          >
            {temContatosPendentes
              ? `${participantesSemEmail.length} ${
                  participantesSemEmail.length === 1
                    ? "contato pendente"
                    : "contatos pendentes"
                }`
              : "Todos os contatos prontos"}
          </span>
        </div>

        {temContatosPendentes && (
          <div className="mt-4 rounded-xl border border-[#C6A15B]/60 bg-[#FDF3DF] p-4 text-sm text-[#6B4A10]">
            <p className="font-semibold">
              Falta informar o e-mail para liberar o sorteio:
            </p>
            <p className="mt-1">
              {participantesSemEmail.map((p) => p.nome).join(", ")}
            </p>
            <button
              type="button"
              onClick={onIrParaPessoas}
              className="mt-3 min-h-[38px] cursor-pointer rounded-lg bg-[#8B2635] px-4 py-1.5 text-xs font-semibold text-[#FFF8EE] hover:bg-[#701D2A]"
            >
              Completar contatos em Pessoas
            </button>
          </div>
        )}

        {gruposValidos.length > 0 && (
          <ul className="mt-4 divide-y divide-[#E3D8C6] border-t border-[#E3D8C6]">
            {gruposValidos.map((g) => (
              <li
                key={g.email}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <span className="font-medium text-[#1E2420]">{g.email}</span>
                <span className="text-xs text-[#525B55]">
                  {g.participantes.length}{" "}
                  {g.participantes.length === 1 ? "envelope" : "envelopes"}:{" "}
                  {g.participantes.map((p) => p.nome).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Regras legíveis */}
      <section className="rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-sm sm:p-6">
        <h3 className="font-serif text-xl text-[#1E2420]">
          Regras e proteções aplicadas
        </h3>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#3B433E]">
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
          <div className="mt-4 rounded-xl border border-[#C6A15B]/60 bg-[#FDF3DF] p-3.5 text-xs text-[#6B4A10]">
            <p className="font-semibold">Prioridade das regras:</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {automaticas.sobreposicoes.map((obs) => (
                <li key={obs}>{obs}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Ações finais */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={onSalvar}
          disabled={
            salvando || confirmando || previewLocal.tipo === "erro_cadastro"
          }
          className="min-h-[46px] cursor-pointer rounded-xl border border-[#D7CBB8] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {salvando ? "Salvando..." : "Salvar rascunho"}
        </button>

        <button
          type="button"
          onClick={onConfirmar}
          disabled={!podeConfirmar}
          className="min-h-[46px] cursor-pointer rounded-xl bg-[#8B2635] px-6 py-2.5 text-sm font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {confirmando
            ? "Confirmando e enviando..."
            : "Confirmar sorteio e enviar"}
        </button>
      </div>
    </div>
  );
}
