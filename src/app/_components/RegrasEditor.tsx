"use client";

import { useState } from "react";
import { descreverRegra, resumirRegrasAutomaticas } from "../_lib/regras-texto";
import type { Pessoa, Regra, TipoRegra } from "../_lib/types";

interface RegrasEditorProps {
  pessoas: Pessoa[];
  regras: Regra[];
  onChange: (novasRegras: Regra[]) => void;
}

type ModoDestino = "pessoa" | "nucleo";

export default function RegrasEditor({
  pessoas,
  regras,
  onChange,
}: RegrasEditorProps) {
  const participantes = pessoas.filter((p) => p.participa);
  const nucleosExistentes = Array.from(
    new Set(
      participantes
        .map((p) => p.nucleoBloqueado?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  );

  const [modoDestino, setModoDestino] = useState<ModoDestino>("pessoa");
  const [de, setDe] = useState("");
  const [para, setPara] = useState("");
  const [nucleoAlvo, setNucleoAlvo] = useState("");
  const [tipo, setTipo] = useState<TipoRegra>("bloquear");
  const [mutua, setMutua] = useState(true);
  const [erroForm, setErroForm] = useState<string | null>(null);

  const automaticas = resumirRegrasAutomaticas(pessoas, regras);

  function adicionarRegraUnica(
    lista: Regra[],
    nova: Regra,
  ): { lista: Regra[]; adicionada: boolean } {
    const jaExiste = lista.some(
      (r) =>
        r.tipo === nova.tipo &&
        ((r.de === nova.de &&
          r.para === nova.para &&
          r.mutua === nova.mutua) ||
          (nova.mutua &&
            r.mutua &&
            r.de === nova.para &&
            r.para === nova.de)),
    );
    if (jaExiste) return { lista, adicionada: false };
    return { lista: [...lista, nova], adicionada: true };
  }

  function handleAdicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!de) {
      setErroForm("Selecione a pessoa de origem.");
      return;
    }

    if (modoDestino === "pessoa") {
      if (!para) {
        setErroForm("Selecione a pessoa de destino.");
        return;
      }
      if (de === para) {
        setErroForm("Selecione duas pessoas diferentes.");
        return;
      }
      const { lista, adicionada } = adicionarRegraUnica(regras, {
        de,
        para,
        tipo,
        mutua,
      });
      if (!adicionada) {
        setErroForm("Esta regra já foi adicionada.");
        return;
      }
      setErroForm(null);
      onChange(lista);
      setPara("");
      return;
    }

    if (!nucleoAlvo) {
      setErroForm("Selecione o núcleo existente.");
      return;
    }
    const membrosNucleo = participantes.filter(
      (p) => p.nucleoBloqueado?.trim() === nucleoAlvo && p.id !== de,
    );
    if (membrosNucleo.length === 0) {
      setErroForm("Não há outros participantes neste núcleo.");
      return;
    }

    let listaAtual = [...regras];
    let houveNova = false;
    for (const membro of membrosNucleo) {
      const res = adicionarRegraUnica(listaAtual, {
        de,
        para: membro.id,
        tipo,
        mutua,
      });
      listaAtual = res.lista;
      if (res.adicionada) houveNova = true;
    }
    if (!houveNova) {
      setErroForm("Todas as regras para este núcleo já estavam cadastradas.");
      return;
    }
    setErroForm(null);
    onChange(listaAtual);
    setNucleoAlvo("");
  }

  function handleRemover(indice: number) {
    onChange(regras.filter((_, i) => i !== indice));
  }

  return (
    <div className="space-y-6">
      {/* Bloqueios automáticos */}
      <section
        id="regras-automaticas"
        tabIndex={-1}
        aria-labelledby="titulo-protecoes-auto"
        className="rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-sm"
      >
        <h2
          id="titulo-protecoes-auto"
          className="font-serif text-xl text-[#173F35]"
        >
          Proteções automáticas da família
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#525B55]">
          Compartilhar apenas o endereço de e-mail entre adultos independentes
          não cria parentesco nem bloqueio automático.
        </p>

        {automaticas.responsaveis.length === 0 &&
        automaticas.nucleos.length === 0 ? (
          <p className="mt-3 text-sm text-[#525B55]">
            Nenhum vínculo de responsável ou núcleo familiar configurado até o
            momento.
          </p>
        ) : (
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#1E2420]">
            {automaticas.responsaveis.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
            {automaticas.nucleos.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Adicionar restrição adicional */}
      <section
        aria-labelledby="titulo-nova-regra"
        className="rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-sm"
      >
        <h2
          id="titulo-nova-regra"
          className="font-serif text-xl text-[#8B2635]"
        >
          Adicionar restrição ou preferência
        </h2>
        <p className="mt-1 text-sm text-[#525B55]">
          Diferencie bloqueios obrigatórios de preferências (“evitar se
          possível”) e escolha o sentido da regra.
        </p>

        {participantes.length < 2 ? (
          <p className="mt-4 rounded-xl border border-[#C6A15B]/50 bg-[#FDF3DF] px-4 py-3 text-sm text-[#6B4A10]">
            Cadastre pelo menos duas pessoas participantes na aba{" "}
            <strong>Pessoas</strong> para criar restrições adicionais.
          </p>
        ) : (
          <form onSubmit={handleAdicionar} className="mt-4 space-y-4">
            {erroForm && (
              <div
                role="alert"
                className="rounded-xl border border-[#8B2635]/30 bg-[#FCECEE] px-4 py-2.5 text-sm text-[#8B2635]"
              >
                {erroForm}
              </div>
            )}

            {nucleosExistentes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModoDestino("pessoa");
                    setErroForm(null);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    modoDestino === "pessoa"
                      ? "border-[#173F35] bg-[#EBF5EE] text-[#173F35]"
                      : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55]"
                  }`}
                >
                  Entre duas pessoas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModoDestino("nucleo");
                    setErroForm(null);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    modoDestino === "nucleo"
                      ? "border-[#173F35] bg-[#EBF5EE] text-[#173F35]"
                      : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55]"
                  }`}
                >
                  Com um núcleo existente
                </button>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="regra-de"
                  className="block text-sm font-semibold text-[#1E2420]"
                >
                  Quem presenteia
                </label>
                <select
                  id="regra-de"
                  value={de}
                  onChange={(e) => setDe(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                >
                  <option value="">Selecione...</option>
                  {participantes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>

              {modoDestino === "pessoa" ? (
                <div>
                  <label
                    htmlFor="regra-para"
                    className="block text-sm font-semibold text-[#1E2420]"
                  >
                    Destinatário
                  </label>
                  <select
                    id="regra-para"
                    value={para}
                    onChange={(e) => setPara(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                  >
                    <option value="">Selecione...</option>
                    {participantes
                      .filter((p) => p.id !== de)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome}
                        </option>
                      ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="regra-nucleo"
                    className="block text-sm font-semibold text-[#1E2420]"
                  >
                    Núcleo familiar existente
                  </label>
                  <select
                    id="regra-nucleo"
                    value={nucleoAlvo}
                    onChange={(e) => setNucleoAlvo(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7CBB8] bg-[#FFF8EE] px-3.5 py-2 text-sm text-[#1E2420] focus:bg-white"
                  >
                    <option value="">Selecione o núcleo...</option>
                    {nucleosExistentes.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset>
                <legend className="text-sm font-semibold text-[#1E2420]">
                  Obrigatoriedade
                </legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTipo("bloquear")}
                    className={`min-h-[42px] cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition ${
                      tipo === "bloquear"
                        ? "border-[#8B2635] bg-[#FCECEE] font-semibold text-[#8B2635]"
                        : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55]"
                    }`}
                  >
                    <div>Bloqueio obrigatório</div>
                    <div className="text-[11px] font-normal opacity-80">
                      Nunca pode ocorrer
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipo("evitar")}
                    className={`min-h-[42px] cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition ${
                      tipo === "evitar"
                        ? "border-[#C6A15B] bg-[#FDF3DF] font-semibold text-[#6B4A10]"
                        : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55]"
                    }`}
                  >
                    <div>Preferência</div>
                    <div className="text-[11px] font-normal opacity-80">
                      Evitar se possível
                    </div>
                  </button>
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1E2420]">
                  Sentido
                </legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMutua(false)}
                    className={`min-h-[42px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      !mutua
                        ? "border-[#173F35] bg-[#EBF5EE] text-[#173F35]"
                        : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55]"
                    }`}
                  >
                    Uma direção (→)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMutua(true)}
                    className={`min-h-[42px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      mutua
                        ? "border-[#173F35] bg-[#EBF5EE] text-[#173F35]"
                        : "border-[#E3D8C6] bg-[#FFF8EE] text-[#525B55]"
                    }`}
                  >
                    Nos dois sentidos (↔)
                  </button>
                </div>
              </fieldset>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] cursor-pointer rounded-xl bg-[#8B2635] px-5 py-2 text-sm font-semibold text-[#FFF8EE] transition hover:bg-[#701D2A]"
              >
                Adicionar regra
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Regras manuais */}
      <section
        id="regras-manuais"
        tabIndex={-1}
        aria-labelledby="titulo-regras-manuais"
        className="rounded-2xl border border-[#E3D8C6] bg-[#FFFDF9] p-5 shadow-sm"
      >
        <h3
          id="titulo-regras-manuais"
          className="font-serif text-xl text-[#1E2420]"
        >
          Restrições adicionais ({regras.length})
        </h3>

        {regras.length === 0 ? (
          <p className="mt-2 text-sm text-[#525B55]">
            Nenhuma restrição adicional cadastrada.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E3D8C6]">
            {regras.map((regra, index) => (
              <li
                key={`${regra.de}-${regra.para}-${regra.tipo}-${regra.mutua}-${index}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      regra.tipo === "bloquear"
                        ? "border-[#8B2635]/30 bg-[#FCECEE] text-[#8B2635]"
                        : "border-[#C6A15B]/60 bg-[#FDF3DF] text-[#6B4A10]"
                    }`}
                  >
                    {regra.tipo === "bloquear"
                      ? "Bloqueio obrigatório"
                      : "Preferência"}
                  </span>
                  <span className="text-sm text-[#1E2420]">
                    {descreverRegra(regra, pessoas)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemover(index)}
                  className="min-h-[34px] cursor-pointer rounded-lg border border-[#8B2635]/25 bg-[#FCECEE] px-3 py-1 text-xs font-semibold text-[#8B2635] hover:bg-[#f8dce0]"
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
