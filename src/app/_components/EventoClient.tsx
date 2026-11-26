"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ApiError,
  carregarPainel,
  confirmarEvento,
  editarEvento,
} from "../_lib/api";
import {
  descreverDiagnostico,
  validarCadastroLocal,
} from "../_lib/regras-texto";
import { emailValido, type Painel, type Pessoa, type Regra } from "../_lib/types";
import CadastroPessoas from "./CadastroPessoas";
import PainelConfirmado from "./PainelConfirmado";
import RegrasEditor from "./RegrasEditor";
import RevisaoConfirmacao from "./RevisaoConfirmacao";

interface EventoClientProps {
  eventoId: string;
}

type AbaEtapa = "pessoas" | "regras" | "revisao";

function sanitizarPessoasParaEnvio(pessoas: Pessoa[]): Pessoa[] {
  const porId = new Map(pessoas.map((p) => [p.id, p]));
  return pessoas.map((p) => {
    const resp = p.responsavelId ? porId.get(p.responsavelId) : undefined;
    const email =
      p.email.trim() || (resp ? resp.email.trim() : "");
    const item: Pessoa = {
      id: p.id,
      nome: p.nome.trim(),
      email,
      participa: Boolean(p.participa),
    };
    if (p.responsavelId && p.responsavelId.trim() !== "") {
      item.responsavelId = p.responsavelId.trim();
    }
    if (p.nucleoBloqueado && p.nucleoBloqueado.trim() !== "" && item.participa) {
      item.nucleoBloqueado = p.nucleoBloqueado.trim();
    }
    if (p.crianca) item.crianca = true;
    if (p.semEmailProprio) item.semEmailProprio = true;
    return item;
  });
}

export default function EventoClient({ eventoId }: EventoClientProps) {
  const [painel, setPainel] = useState<Painel | null>(null);
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [regras, setRegras] = useState<Regra[]>([]);
  const [alteracoesPendentes, setAlteracoesPendentes] = useState(false);
  const [aceitePreferencias, setAceitePreferencias] = useState(false);
  const [aba, setAba] = useState<AbaEtapa>("pessoas");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [naoAutorizado, setNaoAutorizado] = useState(false);
  const [avisoSalvo, setAvisoSalvo] = useState<string | null>(null);

  const sincronizarComPainel = useCallback((dados: Painel) => {
    setPainel(dados);
    setPessoas(dados.pessoas);
    setRegras(dados.regras);
    setAlteracoesPendentes(false);
    setAceitePreferencias(false);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    setNaoAutorizado(false);
    try {
      const dados = await carregarPainel(eventoId);
      sincronizarComPainel(dados);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setNaoAutorizado(true);
      } else {
        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar o evento.",
        );
      }
    } finally {
      setCarregando(false);
    }
  }, [eventoId, sincronizarComPainel]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function handlePessoasChange(novasPessoas: Pessoa[]) {
    const participantesIds = new Set(
      novasPessoas.filter((p) => p.participa).map((p) => p.id),
    );
    const regrasLimpas = regras.filter(
      (r) => participantesIds.has(r.de) && participantesIds.has(r.para),
    );
    setPessoas(novasPessoas);
    setRegras(regrasLimpas);
    setAlteracoesPendentes(true);
    setAceitePreferencias(false);
    setAvisoSalvo(null);
    setErro(null);
  }

  function handleRegrasChange(novasRegras: Regra[]) {
    setRegras(novasRegras);
    setAlteracoesPendentes(true);
    setAceitePreferencias(false);
    setAvisoSalvo(null);
    setErro(null);
  }

  const previewLocal = useMemo(
    () => validarCadastroLocal(pessoas, regras),
    [pessoas, regras],
  );

  const resumoBarra = useMemo(() => {
    if (previewLocal.tipo === "erro_cadastro") {
      return {
        titulo: previewLocal.mensagem,
        tom: "erro" as const,
      };
    }
    const info = descreverDiagnostico(previewLocal.diagnostico, pessoas);
    return { titulo: info.titulo, tom: info.tom };
  }, [previewLocal, pessoas]);

  async function persistirEdicao(): Promise<Painel | null> {
    if (!painel) return null;
    if (previewLocal.tipo === "erro_cadastro") {
      setErro(previewLocal.mensagem);
      return null;
    }

    const pessoasProntas = sanitizarPessoasParaEnvio(pessoas);
    const pessoaInvalida = pessoasProntas.find(
      (p) => !p.nome || !p.email || !emailValido(p.email),
    );
    if (pessoaInvalida) {
      setErro(
        `Verifique o nome e o e-mail de "${pessoaInvalida.nome || "participante"}".`,
      );
      return null;
    }

    setSalvando(true);
    setErro(null);
    setAvisoSalvo(null);
    try {
      const atualizado = await editarEvento({
        id: painel.id,
        versao: painel.versao,
        pessoas: pessoasProntas,
        regras,
      });
      setPainel(atualizado);
      setAceitePreferencias(false);
      setPessoas(atualizado.pessoas);
      setRegras(atualizado.regras);
      setAlteracoesPendentes(false);
      setAvisoSalvo("Alterações salvas e validadas no servidor.");
      return atualizado;
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar as alterações.",
      );
      return null;
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvar() {
    await persistirEdicao();
  }

  async function handleConfirmar() {
    if (!painel) return;
    setErro(null);
    setAvisoSalvo(null);

    let painelAtual = painel;
    if (alteracoesPendentes) {
      const salvo = await persistirEdicao();
      if (!salvo) return;
      painelAtual = salvo;
    }

    const diag = painelAtual.diagnostico;
    if (!diag || diag.estado === "impossivel") {
      setErro("Não é possível confirmar enquanto o sorteio for impossível.");
      return;
    }
    if (diag.estado === "revisar_preferencias" && !aceitePreferencias) {
      setErro(
        "Marque a confirmação aceitando o mínimo de preferências antes de sortear.",
      );
      return;
    }

    setConfirmando(true);
    try {
      const confirmado = await confirmarEvento({
        id: painelAtual.id,
        versao: painelAtual.versao,
        aceite: aceitePreferencias,
      });
      sincronizarComPainel(confirmado);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível confirmar o sorteio.",
      );
    } finally {
      setConfirmando(false);
    }
  }

  if (carregando) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#e6dfd3] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#e6dfd3] border-t-[#1b4d3e]" />
          <p className="text-sm font-medium text-[#5b635e]">
            Carregando evento...
          </p>
        </div>
      </main>
    );
  }

  if (naoAutorizado) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#e6dfd3] bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#1f2421]">
            Sessão necessária
          </h1>
          <p className="mt-2 text-sm text-[#5b635e]">
            Entre como organizador para acessar e editar este evento.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#1b4d3e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13382d]"
          >
            Ir para o login
          </Link>
        </div>
      </main>
    );
  }

  if (!painel) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900">
          <h1 className="text-lg font-bold">Evento indisponível</h1>
          <p className="mt-1 text-sm">
            {erro ?? "Não foi possível localizar este evento."}
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#1f2421] shadow-sm"
          >
            Voltar para meus eventos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <header className="mb-6 border-b border-[#e6dfd3] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1b4d3e] hover:underline"
          >
            ← Meus eventos
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#e6dfd3] bg-white px-3 py-1 text-xs font-semibold text-[#5b635e]">
              Versão {painel.versao}
            </span>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                painel.confirmado
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {painel.confirmado ? "Confirmado" : "Rascunho"}
            </span>
            {painel.local && (
              <Link
                href={`/eventos/${painel.id}/caixa`}
                className="rounded-full border border-[#d6cec0] bg-[#faf7f2] px-3 py-1 text-xs font-semibold text-[#1f2421] hover:bg-[#efe8dc]"
              >
                Caixa (dev)
              </Link>
            )}
          </div>
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#1f2421] sm:text-3xl">
          {painel.nome}
        </h1>
      </header>

      {painel.confirmado ? (
        <PainelConfirmado
          painel={painel}
          onPainelAtualizado={sincronizarComPainel}
          onRecarregar={carregar}
        />
      ) : (
        <div className="space-y-6">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
              resumoBarra.tom === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : resumoBarra.tom === "aviso"
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            <div>
              <span className="font-semibold">Validação adaptativa: </span>
              <span>{resumoBarra.titulo}</span>
            </div>
            {alteracoesPendentes && (
              <button
                type="button"
                onClick={handleSalvar}
                disabled={salvando || previewLocal.tipo === "erro_cadastro"}
                className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2421] shadow-sm transition hover:bg-[#faf7f2] disabled:opacity-50"
              >
                {salvando ? "Salvando..." : "Salvar alterações"}
              </button>
            )}
          </div>

          {erro && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {erro}
            </div>
          )}

          {avisoSalvo && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {avisoSalvo}
            </div>
          )}

          <nav
            aria-label="Etapas do cadastro"
            className="grid grid-cols-3 gap-2 rounded-2xl border border-[#e6dfd3] bg-white p-1.5"
          >
            <button
              type="button"
              onClick={() => setAba("pessoas")}
              className={`min-h-[42px] cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                aba === "pessoas"
                  ? "bg-[#1b4d3e] text-white"
                  : "text-[#5b635e] hover:bg-[#faf7f2]"
              }`}
            >
              1. Pessoas ({pessoas.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("regras")}
              className={`min-h-[42px] cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                aba === "regras"
                  ? "bg-[#1b4d3e] text-white"
                  : "text-[#5b635e] hover:bg-[#faf7f2]"
              }`}
            >
              2. Regras ({regras.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("revisao")}
              className={`min-h-[42px] cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                aba === "revisao"
                  ? "bg-[#1b4d3e] text-white"
                  : "text-[#5b635e] hover:bg-[#faf7f2]"
              }`}
            >
              3. Revisão e sorteio
            </button>
          </nav>

          {aba === "pessoas" && (
            <>
              <CadastroPessoas
                pessoas={pessoas}
                onChange={handlePessoasChange}
              />
              <div className="flex flex-wrap justify-between gap-3">
                <button
                  type="button"
                  onClick={handleSalvar}
                  disabled={salvando || previewLocal.tipo === "erro_cadastro"}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-[#d6cec0] bg-white px-5 py-2 text-sm font-semibold text-[#1f2421] hover:bg-[#f3eee5] disabled:opacity-50"
                >
                  {salvando ? "Salvando..." : "Salvar rascunho"}
                </button>
                <button
                  type="button"
                  onClick={() => setAba("regras")}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-[#1b4d3e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13382d]"
                >
                  Avançar para regras →
                </button>
              </div>
            </>
          )}

          {aba === "regras" && (
            <>
              <RegrasEditor
                pessoas={pessoas}
                regras={regras}
                onChange={handleRegrasChange}
              />
              <div className="flex flex-wrap justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setAba("pessoas")}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-[#d6cec0] bg-white px-5 py-2 text-sm font-semibold text-[#1f2421] hover:bg-[#f3eee5]"
                >
                  ← Voltar para pessoas
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSalvar}
                    disabled={salvando || previewLocal.tipo === "erro_cadastro"}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-[#d6cec0] bg-white px-5 py-2 text-sm font-semibold text-[#1f2421] hover:bg-[#f3eee5] disabled:opacity-50"
                  >
                    {salvando ? "Salvando..." : "Salvar rascunho"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAba("revisao")}
                    className="min-h-[44px] cursor-pointer rounded-xl bg-[#1b4d3e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13382d]"
                  >
                    Ir para revisão →
                  </button>
                </div>
              </div>
            </>
          )}

          {aba === "revisao" && (
            <RevisaoConfirmacao
              pessoas={pessoas}
              regras={regras}
              previewLocal={previewLocal}
              diagnosticoServidor={painel.diagnostico}
              alteracoesPendentes={alteracoesPendentes}
              aceitePreferencias={aceitePreferencias}
              onAceiteChange={setAceitePreferencias}
              onSalvar={handleSalvar}
              onConfirmar={handleConfirmar}
              salvando={salvando}
              confirmando={confirmando}
            />
          )}
        </div>
      )}
    </main>
  );
}
