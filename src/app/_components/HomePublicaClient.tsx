"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ApiError, listarEventos } from "../_lib/api";
import {
  descreverDiagnostico,
  gerarParesDemoLocal,
  validarCadastroLocal,
} from "../_lib/regras-texto";
import type { Pessoa } from "../_lib/types";
import CabecalhoPublico from "./CabecalhoPublico";

const DEMO_INICIAL: Pessoa[] = [
  {
    id: "demo-suellem",
    nome: "Suellem",
    email: "suellem@exemplo.test",
    participa: true,
  },
  {
    id: "demo-bia",
    nome: "Bia",
    email: "suellem@exemplo.test",
    participa: true,
    responsavelId: "demo-suellem",
    crianca: true,
    semEmailProprio: true,
  },
  {
    id: "demo-lara",
    nome: "Lara",
    email: "suellem@exemplo.test",
    participa: true,
    responsavelId: "demo-suellem",
    crianca: true,
    semEmailProprio: true,
  },
  {
    id: "demo-ana",
    nome: "Ana",
    email: "ana@exemplo.test",
    participa: true,
  },
  {
    id: "demo-rui",
    nome: "Rui",
    email: "rui@exemplo.test",
    participa: true,
  },
];

export default function HomePublicaClient() {
  const [autenticado, setAutenticado] = useState(false);
  const [organizador, setOrganizador] = useState<string | null>(null);

  const [demoAberto, setDemoAberto] = useState(false);
  const [demoPessoas, setDemoPessoas] = useState<Pessoa[]>(DEMO_INICIAL);
  const [nomeSextaPessoa, setNomeSextaPessoa] = useState("Carlos");
  const [paresDemo, setParesDemo] = useState<Array<{
    de: Pessoa;
    para: Pessoa;
  }> | null>(null);
  const [envelopeSelecionadoId, setEnvelopeSelecionadoId] = useState<
    string | null
  >(null);
  const [envelopeAberto, setEnvelopeAberto] = useState(false);

  const secaoDemoRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let ativo = true;
    listarEventos()
      .then((res) => {
        if (!ativo) return;
        setAutenticado(true);
        setOrganizador(res.organizador || null);
      })
      .catch((err) => {
        if (!ativo) return;
        if (err instanceof ApiError && err.status === 401) {
          setAutenticado(false);
        }
      });
    return () => {
      ativo = false;
    };
  }, []);

  const temSextaPessoa = demoPessoas.length >= 6;
  const preview = useMemo(
    () => validarCadastroLocal(demoPessoas, []),
    [demoPessoas],
  );
  const infoDiagnostico = useMemo(() => {
    if (preview.tipo === "erro_cadastro") {
      return {
        titulo: "Revise os participantes",
        detalhe: preview.mensagem,
        tom: "erro" as const,
      };
    }
    return descreverDiagnostico(preview.diagnostico, demoPessoas);
  }, [preview, demoPessoas]);

  const emailsDistintos = useMemo(
    () =>
      new Set(
        demoPessoas
          .map((p) => p.email.trim().toLowerCase())
          .filter((e) => e !== ""),
      ).size,
    [demoPessoas],
  );

  function abrirDemonstracao() {
    setDemoAberto(true);
    setTimeout(() => {
      secaoDemoRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  function handleIncluirSextaPessoa(e: React.FormEvent) {
    e.preventDefault();
    if (temSextaPessoa) return;
    const nomeLimpo = nomeSextaPessoa.trim() || "Carlos";
    const slug =
      nomeLimpo
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "convidado";
    const novaLista: Pessoa[] = [
      ...demoPessoas,
      {
        id: "demo-sexta",
        nome: nomeLimpo,
        email: `${slug}@exemplo.test`,
        participa: true,
      },
    ];
    setDemoPessoas(novaLista);
    const pares = gerarParesDemoLocal(novaLista, []);
    setParesDemo(pares);
    setEnvelopeSelecionadoId("demo-bia");
    setEnvelopeAberto(false);
  }

  function handleRestaurarDemo() {
    setDemoPessoas(DEMO_INICIAL);
    setParesDemo(null);
    setEnvelopeSelecionadoId(null);
    setEnvelopeAberto(false);
  }

  function handleGerarExemplo() {
    const pares = gerarParesDemoLocal(demoPessoas, []);
    setParesDemo(pares);
    setEnvelopeSelecionadoId(demoPessoas[1]?.id ?? demoPessoas[0]?.id ?? null);
    setEnvelopeAberto(false);
  }

  const parSelecionado = useMemo(() => {
    if (!paresDemo || !envelopeSelecionadoId) return null;
    return paresDemo.find((p) => p.de.id === envelopeSelecionadoId) ?? null;
  }, [paresDemo, envelopeSelecionadoId]);

  const hrefCriar = autenticado
    ? "/eventos?criar=1"
    : "/login?next=%2Feventos%3Fcriar%3D1";

  return (
    <div className="min-h-screen bg-[#FFF8EE]">
      <CabecalhoPublico
        autenticado={autenticado}
        organizador={organizador}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
        {/* Hero */}
        <section className="grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div>
            <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-[#8B2635] sm:text-5xl">
              Amigo secreto com as regras da sua família
            </h1>

            <div
              aria-hidden="true"
              className="mt-5 h-[3px] w-12 rounded-full bg-[#C6A15B]"
            />

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#3B433E] sm:text-lg">
              Inclua as crianças, escolha quem pode tirar quem e envie um
              resultado individual para cada participante.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href={hrefCriar}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#8B2635] px-6 py-3 text-base font-semibold text-[#FFF8EE] shadow-sm transition hover:bg-[#701D2A]"
              >
                <span>Criar meu sorteio</span>
                <span aria-hidden="true">→</span>
              </Link>

              <button
                type="button"
                onClick={abrirDemonstracao}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-[#C6A15B] bg-[#FFFDF9] px-5 py-3 text-sm font-semibold text-[#173F35] transition hover:bg-[#F7EFE2]"
              >
                Experimentar com uma família de exemplo
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#E3D8C6] bg-[#173F35] shadow-md">
            <img
              src="/presentes.webp"
              alt="Presentes embrulhados em papel kraft com fita de veludo bordô e ramos de pinheiro"
              className="aspect-[4/3] w-full object-cover sm:aspect-[5/4]"
            />
          </div>
        </section>

        {/* Como funciona */}
        <section
          aria-labelledby="como-funciona-titulo"
          className="mt-12 border-t border-[#E3D8C6] pt-8 sm:mt-16 sm:pt-10"
        >
          <div className="grid gap-6 lg:grid-cols-[200px_1fr] lg:items-start">
            <h2
              id="como-funciona-titulo"
              className="font-serif text-2xl text-[#173F35]"
            >
              Como funciona
            </h2>

            <ol className="grid gap-6 sm:grid-cols-3">
              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C6A15B] text-xs font-bold text-[#1E2420]">
                  1
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1E2420]">
                    Cadastre a família
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#525B55]">
                    Inclua adultos, crianças sem e-mail e responsáveis que só
                    recebem os resultados.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C6A15B] text-xs font-bold text-[#1E2420]">
                  2
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1E2420]">
                    Revise as regras
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#525B55]">
                    Combine núcleos familiares, bloqueios e preferências com
                    diagnóstico em tempo real.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C6A15B] text-xs font-bold text-[#1E2420]">
                  3
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1E2420]">
                    Envie os resultados
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#525B55]">
                    Cada participante recebe um envelope individual, mesmo em
                    caixas compartilhadas.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* Família de exemplo interativa (isolada de eventos/envios reais) */}
        <section
          id="exemplo-familia"
          ref={secaoDemoRef}
          aria-labelledby="demo-titulo"
          className="mt-12 rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-sm sm:mt-16 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3D8C6] pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#173F35]">
                Demonstração interativa · Sem cadastro e sem envio real
              </p>
              <h2
                id="demo-titulo"
                className="mt-1 font-serif text-2xl text-[#8B2635] sm:text-3xl"
              >
                Veja o validador em ação com uma família de exemplo
              </h2>
              <p className="mt-1 text-sm text-[#525B55]">
                Suellem é responsável por Bia e Lara, que recebem na mesma caixa
                de e-mail. Com apenas Ana e Rui de fora, falta uma pessoa para
                fechar o sorteio.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!demoAberto && (
                <button
                  type="button"
                  onClick={() => setDemoAberto(true)}
                  className="min-h-[40px] cursor-pointer rounded-xl bg-[#173F35] px-4 py-2 text-xs font-semibold text-[#FFF8EE] transition hover:bg-[#102D26]"
                >
                  Abrir família de exemplo
                </button>
              )}
              {temSextaPessoa && (
                <button
                  type="button"
                  onClick={handleRestaurarDemo}
                  className="min-h-[40px] cursor-pointer rounded-xl border border-[#E3D8C6] bg-[#FFF8EE] px-4 py-2 text-xs font-semibold text-[#1E2420] transition hover:bg-[#F7EFE2]"
                >
                  Restaurar 5 pessoas
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
            {/* Diagnóstico primeiro no celular, ao lado no desktop */}
            <aside className="order-first space-y-4 lg:order-last">
              <div
                className={`rounded-xl border border-[#E3D8C6] border-l-4 p-4 ${
                  infoDiagnostico.tom === "ok"
                    ? "border-l-[#173F35] bg-[#EBF5EE] text-[#173F35]"
                    : "border-l-[#C6A15B] bg-[#FDF3DF] text-[#1E2420]"
                }`}
              >
                <h3
                  className={`font-serif text-lg ${
                    infoDiagnostico.tom === "ok"
                      ? "text-[#173F35]"
                      : "text-[#8B2635]"
                  }`}
                >
                  {infoDiagnostico.titulo}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#3B433E]">
                  {infoDiagnostico.detalhe}
                </p>
              </div>

              <div className="border-t border-[#E3D8C6] pt-4">
                <p className="font-serif text-2xl text-[#8B2635]">
                  {demoPessoas.length} participantes
                </p>
                <p className="text-sm text-[#525B55]">
                  {emailsDistintos} endereços de e-mail
                </p>
              </div>

              {!temSextaPessoa ? (
                <form
                  onSubmit={handleIncluirSextaPessoa}
                  className="space-y-3 rounded-xl border border-[#E3D8C6] bg-[#FFF8EE] p-4"
                >
                  <label
                    htmlFor="demo-sexta-pessoa"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#173F35]"
                  >
                    Incluir 6ª pessoa para resolver o conflito
                  </label>
                  <input
                    id="demo-sexta-pessoa"
                    type="text"
                    value={nomeSextaPessoa}
                    onChange={(e) => setNomeSextaPessoa(e.target.value)}
                    placeholder="Nome da 6ª pessoa"
                    className="min-h-[40px] w-full rounded-lg border border-[#D7CBB8] bg-white px-3 py-2 text-sm text-[#1E2420]"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] w-full cursor-pointer rounded-xl bg-[#8B2635] px-4 py-2 text-sm font-semibold text-[#FFF8EE] transition hover:bg-[#701D2A]"
                  >
                    + Incluir {nomeSextaPessoa.trim() || "Carlos"}
                  </button>
                </form>
              ) : (
                <div className="rounded-xl border border-[#173F35]/20 bg-[#EBF5EE] p-4">
                  <p className="text-xs font-semibold text-[#173F35]">
                    Conflito resolvido! Agora cada integrante do núcleo tem 3
                    destinatários possíveis.
                  </p>
                  <button
                    type="button"
                    onClick={handleGerarExemplo}
                    className="mt-3 min-h-[40px] w-full cursor-pointer rounded-xl bg-[#173F35] px-4 py-2 text-xs font-semibold text-[#FFF8EE] transition hover:bg-[#102D26]"
                  >
                    Sortear envelopes de exemplo
                  </button>
                </div>
              )}
            </aside>

            {/* Lista agrupada da demonstração */}
            <div className="space-y-5">
              <div className="divide-y divide-[#E3D8C6]">
                {/* Núcleo Suellem */}
                <div className="py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#8B2635]/30 bg-[#FFF8EE] text-xs font-bold text-[#8B2635]">
                      S
                    </span>
                    <div>
                      <p className="font-semibold text-[#1E2420]">Suellem</p>
                      <p className="text-xs text-[#525B55]">
                        Responsável · suellem@exemplo.test
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 ml-4 space-y-2 border-l border-[#D7CBB8] pl-5">
                    {demoPessoas
                      .filter((p) => p.responsavelId === "demo-suellem")
                      .map((dep) => (
                        <div key={dep.id} className="relative py-1">
                          <span
                            aria-hidden="true"
                            className="absolute -left-5 top-4 h-px w-4 bg-[#D7CBB8]"
                          />
                          <p className="font-semibold text-[#1E2420]">
                            {dep.nome}
                          </p>
                          <p className="text-xs text-[#525B55]">
                            Recebe pelo e-mail de Suellem
                          </p>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Adultos independentes */}
                {demoPessoas
                  .filter(
                    (p) =>
                      p.id !== "demo-suellem" &&
                      p.responsavelId !== "demo-suellem",
                  )
                  .map((p) => (
                    <div key={p.id} className="flex items-center gap-3 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#8B2635]/30 bg-[#FFF8EE] text-xs font-bold text-[#8B2635]">
                        {p.nome[0]?.toUpperCase()}
                      </span>
                      <div>
                        <p className="font-semibold text-[#1E2420]">{p.nome}</p>
                        <p className="text-xs text-[#525B55]">{p.email}</p>
                      </div>
                    </div>
                  ))}
              </div>

              {/* Envelope de exemplo */}
              {paresDemo && parSelecionado && (
                <div className="rounded-xl border border-[#C6A15B]/50 bg-[#FFF8EE] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-lg text-[#173F35]">
                      Envelope de exemplo
                    </h3>
                    <label className="flex items-center gap-2 text-xs font-medium text-[#525B55]">
                      <span>Abrir como:</span>
                      <select
                        value={envelopeSelecionadoId ?? ""}
                        onChange={(e) => {
                          setEnvelopeSelecionadoId(e.target.value);
                          setEnvelopeAberto(false);
                        }}
                        className="rounded-lg border border-[#D7CBB8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E2420]"
                      >
                        {demoPessoas.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nome}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {!envelopeAberto ? (
                    <div className="mt-4 flex flex-col items-center justify-between gap-4 rounded-xl border border-[#E3D8C6] bg-white p-4 text-center sm:flex-row sm:text-left">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#8B2635]">
                          Envelope de {parSelecionado.de.nome}
                        </p>
                        <p className="mt-0.5 text-sm text-[#525B55]">
                          {parSelecionado.de.responsavelId
                            ? "Entregue na caixa de Suellem com identificação do participante."
                            : "Entregue individualmente sem expor os demais pares."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEnvelopeAberto(true)}
                        className="min-h-[42px] shrink-0 cursor-pointer rounded-xl bg-[#8B2635] px-4 py-2 text-sm font-semibold text-[#FFF8EE] transition hover:bg-[#701D2A]"
                      >
                        Abrir envelope de exemplo
                      </button>
                    </div>
                  ) : (
                    <div className="animate-reveal-card mt-4 rounded-xl bg-[#173F35] p-4 text-[#FFF8EE]">
                      <p className="text-xs uppercase tracking-wider text-[#F5DFB5]">
                        Resultado de exemplo para {parSelecionado.de.nome}
                      </p>
                      <p className="mt-1 font-serif text-2xl">
                        {parSelecionado.para.nome}
                      </p>
                      <button
                        type="button"
                        onClick={() => setEnvelopeAberto(false)}
                        className="mt-3 cursor-pointer text-xs font-semibold text-[#F5DFB5] underline hover:text-white"
                      >
                        Fechar envelope
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
