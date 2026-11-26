"use client";

import { useState } from "react";
import Link from "next/link";
import { corrigirEmail, retomarEnvios } from "../_lib/api";
import {
  emailValido,
  formatarEstadoEntrega,
  type Entrega,
  type EstadoEntrega,
  type Painel,
  type Pessoa,
} from "../_lib/types";

interface PainelConfirmadoProps {
  painel: Painel;
  onPainelAtualizado: (novoPainel: Painel) => void;
  onRecarregar: () => Promise<void>;
}

export default function PainelConfirmado({
  painel,
  onPainelAtualizado,
  onRecarregar,
}: PainelConfirmadoProps) {
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const [alvoCorrecao, setAlvoCorrecao] = useState<Pessoa | null>(null);
  const [idsSelecionados, setIdsSelecionados] = useState<string[]>([]);
  const [novoEmail, setNovoEmail] = useState("");

  const participantes = painel.pessoas.filter((p) => p.participa);
  const entregaPorPessoa = new Map<string, Entrega>();
  for (const e of painel.entregas) {
    entregaPorPessoa.set(e.pessoaId, e);
  }

  const contagem = {
    aceito: 0,
    pendente: 0,
    verificar: 0,
    falha: 0,
  };
  for (const p of participantes) {
    const estado: EstadoEntrega =
      entregaPorPessoa.get(p.id)?.estado ?? "pendente";
    contagem[estado] = (contagem[estado] ?? 0) + 1;
  }

  const haPendenciasOuFalhas =
    contagem.pendente > 0 || contagem.falha > 0 || contagem.verificar > 0;

  async function handleRetomar() {
    setErro(null);
    setMensagemSucesso(null);
    setProcessando(true);
    try {
      const atualizado = await retomarEnvios({
        id: painel.id,
        versao: painel.versao,
      });
      onPainelAtualizado(atualizado);
      setMensagemSucesso("Processamento de envios pendentes concluído.");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível retomar os envios.",
      );
    } finally {
      setProcessando(false);
    }
  }

  function abrirCorrecao(pessoa: Pessoa) {
    setErro(null);
    setMensagemSucesso(null);
    setAlvoCorrecao(pessoa);
    setIdsSelecionados([pessoa.id]);
    setNovoEmail(pessoa.email);
  }

  function fecharCorrecao() {
    setAlvoCorrecao(null);
    setIdsSelecionados([]);
    setNovoEmail("");
  }

  function alternarIdCorrecao(id: string) {
    setIdsSelecionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleCorrigirEmail(e: React.FormEvent) {
    e.preventDefault();
    const emailLimpo = novoEmail.trim();
    if (idsSelecionados.length === 0) {
      setErro("Selecione pelo menos uma inscrição para corrigir o e-mail.");
      return;
    }
    if (!emailLimpo || !emailValido(emailLimpo)) {
      setErro("Informe um endereço de e-mail válido.");
      return;
    }

    setErro(null);
    setMensagemSucesso(null);
    setProcessando(true);
    try {
      const atualizado = await corrigirEmail({
        id: painel.id,
        versao: painel.versao,
        ids: idsSelecionados,
        email: emailLimpo,
      });
      onPainelAtualizado(atualizado);
      fecharCorrecao();
      setMensagemSucesso(
        "E-mail atualizado, acesso anterior revogado e novo link emitido.",
      );
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível corrigir o endereço de e-mail.",
      );
    } finally {
      setProcessando(false);
    }
  }

  const inscricoesMesmoEmail = alvoCorrecao
    ? participantes.filter(
        (p) =>
          p.email.trim().toLowerCase() ===
          alvoCorrecao.email.trim().toLowerCase(),
      )
    : [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full border border-emerald-300 bg-white px-3 py-0.5 text-xs font-semibold text-emerald-800">
              Sorteio confirmado
            </span>
            <h2 className="mt-2 text-xl font-bold">
              Pares gravados com segurança
            </h2>
            <p className="mt-1 text-sm text-emerald-900">
              Os resultados individuais não são exibidos neste painel para
              manter o segredo da brincadeira. Acompanhe os envios abaixo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {painel.local && (
              <Link
                href={`/eventos/${painel.id}/caixa`}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#1b4d3e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#13382d]"
              >
                Abrir caixa de mensagens (dev)
              </Link>
            )}
            <button
              type="button"
              onClick={() => void onRecarregar()}
              disabled={processando}
              className="min-h-[42px] cursor-pointer rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-100 disabled:opacity-60"
            >
              Atualizar status
            </button>
          </div>
        </div>
      </section>

      {erro && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {erro}
        </div>
      )}

      {mensagemSucesso && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {mensagemSucesso}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">Aceitos</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {contagem.aceito}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">Pendentes</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {contagem.pendente}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">Verificar</p>
          <p className="mt-1 text-2xl font-bold text-orange-700">
            {contagem.verificar}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">Falhas</p>
          <p className="mt-1 text-2xl font-bold text-red-700">
            {contagem.falha}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#1f2421]">
              Entregas por participante ({participantes.length})
            </h3>
            <p className="mt-0.5 text-xs text-[#5b635e]">
              Se um envio falhar ou ficar pendente, use “Retomar envios” ou
              corrija o endereço de e-mail.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRetomar}
            disabled={processando}
            className={`min-h-[42px] cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              haPendenciasOuFalhas
                ? "bg-[#c2412d] text-white hover:bg-[#a13322]"
                : "border border-[#d6cec0] bg-[#faf7f2] text-[#1f2421] hover:bg-[#efe8dc]"
            }`}
          >
            {processando ? "Processando..." : "Retomar envios"}
          </button>
        </div>

        <ul className="mt-5 divide-y divide-[#eee7db]">
          {participantes.map((pessoa) => {
            const entrega = entregaPorPessoa.get(pessoa.id);
            const infoEstado = formatarEstadoEntrega(
              entrega?.estado ?? "pendente",
            );
            const responsavel = pessoa.responsavelId
              ? painel.pessoas.find((p) => p.id === pessoa.responsavelId)?.nome
              : null;

            return (
              <li
                key={pessoa.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#1f2421]">
                      {pessoa.nome}
                    </span>
                    <span
                      title={infoEstado.descricao}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${infoEstado.classe}`}
                    >
                      {infoEstado.rotulo}
                    </span>
                  </div>
                  <p className="text-xs text-[#5b635e]">
                    E-mail:{" "}
                    <span className="font-medium text-[#1f2421]">
                      {pessoa.email}
                    </span>
                    {responsavel ? ` • Responsável: ${responsavel}` : ""}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => abrirCorrecao(pessoa)}
                    className="cursor-pointer rounded-lg border border-[#e6dfd3] bg-[#faf7f2] px-3 py-1.5 text-xs font-semibold text-[#1f2421] transition hover:bg-[#efe8dc]"
                  >
                    Corrigir e-mail
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {alvoCorrecao && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-corrigir-email"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#e6dfd3] bg-white p-6 shadow-xl">
            <h3
              id="titulo-corrigir-email"
              className="text-lg font-bold text-[#1f2421]"
            >
              Corrigir endereço de e-mail
            </h3>
            <p className="mt-1 text-sm text-[#5b635e]">
              O par sorteado será preservado. O link anterior das inscrições
              selecionadas será revogado e um novo link será enviado.
            </p>

            <form onSubmit={handleCorrigirEmail} className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#1f2421]">
                    Inscrições com o e-mail {alvoCorrecao.email}:
                  </span>
                  {inscricoesMesmoEmail.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setIdsSelecionados(
                          inscricoesMesmoEmail.map((item) => item.id),
                        )
                      }
                      className="cursor-pointer text-xs font-semibold text-[#1b4d3e] hover:underline"
                    >
                      Selecionar todas
                    </button>
                  )}
                </div>

                <div className="mt-2 space-y-2 rounded-xl border border-[#e6dfd3] bg-[#faf7f2] p-3">
                  {inscricoesMesmoEmail.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#1f2421]"
                    >
                      <input
                        type="checkbox"
                        checked={idsSelecionados.includes(item.id)}
                        onChange={() => alternarIdCorrecao(item.id)}
                        className="h-4 w-4 accent-[#1b4d3e]"
                      />
                      <span>{item.nome}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="corrigir-novo-email"
                  className="block text-sm font-medium text-[#1f2421]"
                >
                  Novo endereço de e-mail
                </label>
                <input
                  id="corrigir-novo-email"
                  type="email"
                  value={novoEmail}
                  onChange={(e) => setNovoEmail(e.target.value)}
                  placeholder="novo@exemplo.com"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={fecharCorrecao}
                  disabled={processando}
                  className="min-h-[40px] cursor-pointer rounded-xl border border-[#e6dfd3] bg-white px-4 py-2 text-sm font-medium text-[#1f2421] hover:bg-[#faf7f2]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processando}
                  className="min-h-[40px] cursor-pointer rounded-xl bg-[#1b4d3e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#13382d] disabled:opacity-60"
                >
                  {processando ? "Salvando..." : "Salvar e reenviar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
