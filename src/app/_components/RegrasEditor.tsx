"use client";

import { useState } from "react";
import { descreverRegra, resumirRegrasAutomaticas } from "../_lib/regras-texto";
import type { Pessoa, Regra, TipoRegra } from "../_lib/types";

interface RegrasEditorProps {
  pessoas: Pessoa[];
  regras: Regra[];
  onChange: (novasRegras: Regra[]) => void;
}

export default function RegrasEditor({
  pessoas,
  regras,
  onChange,
}: RegrasEditorProps) {
  const participantes = pessoas.filter((p) => p.participa);
  const [de, setDe] = useState("");
  const [para, setPara] = useState("");
  const [tipo, setTipo] = useState<TipoRegra>("bloquear");
  const [mutua, setMutua] = useState(true);
  const [erroForm, setErroForm] = useState<string | null>(null);

  const automaticas = resumirRegrasAutomaticas(pessoas, regras);

  function handleAdicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!de || !para) {
      setErroForm("Selecione as duas pessoas participantes.");
      return;
    }
    if (de === para) {
      setErroForm("Selecione duas pessoas diferentes.");
      return;
    }

    const jaExiste = regras.some(
      (r) =>
        r.tipo === tipo &&
        ((r.de === de && r.para === para && r.mutua === mutua) ||
          (mutua && r.mutua && r.de === para && r.para === de)),
    );
    if (jaExiste) {
      setErroForm("Esta regra já foi adicionada.");
      return;
    }

    setErroForm(null);
    onChange([...regras, { de, para, tipo, mutua }]);
    setPara("");
  }

  function handleRemover(indice: number) {
    onChange(regras.filter((_, i) => i !== indice));
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-[#1f2421]">
          Adicionar regra entre participantes
        </h2>
        <p className="mt-1 text-sm text-[#5b635e]">
          Combine bloqueios obrigatórios (uma direção ou nos dois sentidos) e
          preferências de “evitar se possível”.
        </p>

        {participantes.length < 2 ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Cadastre pelo menos duas pessoas participantes para criar regras
            entre elas.
          </p>
        ) : (
          <form onSubmit={handleAdicionar} className="mt-5 space-y-4">
            {erroForm && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800"
              >
                {erroForm}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="regra-de"
                  className="block text-sm font-medium text-[#1f2421]"
                >
                  Participante de origem
                </label>
                <select
                  id="regra-de"
                  value={de}
                  onChange={(e) => setDe(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
                >
                  <option value="">Selecione...</option>
                  {participantes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="regra-para"
                  className="block text-sm font-medium text-[#1f2421]"
                >
                  Participante de destino
                </label>
                <select
                  id="regra-para"
                  value={para}
                  onChange={(e) => setPara(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="regra-tipo"
                  className="block text-sm font-medium text-[#1f2421]"
                >
                  Tipo da regra
                </label>
                <select
                  id="regra-tipo"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoRegra)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
                >
                  <option value="bloquear">
                    Bloquear obrigatoriamente (não pode tirar)
                  </option>
                  <option value="evitar">
                    Preferência: evitar se possível
                  </option>
                </select>
              </div>

              <div>
                <span className="block text-sm font-medium text-[#1f2421]">
                  Sentido
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMutua(false)}
                    className={`min-h-[42px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      !mutua
                        ? "border-[#1b4d3e] bg-[#1b4d3e]/10 text-[#13382d]"
                        : "border-[#e6dfd3] bg-[#faf7f2] text-[#5b635e]"
                    }`}
                  >
                    Uma direção (→)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMutua(true)}
                    className={`min-h-[42px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      mutua
                        ? "border-[#1b4d3e] bg-[#1b4d3e]/10 text-[#13382d]"
                        : "border-[#e6dfd3] bg-[#faf7f2] text-[#5b635e]"
                    }`}
                  >
                    Nos dois sentidos (↔)
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] cursor-pointer rounded-xl bg-[#1b4d3e] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#13382d]"
              >
                Adicionar regra
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold text-[#1f2421]">
          Regras manuais ({regras.length})
        </h3>
        {regras.length === 0 ? (
          <p className="mt-2 text-sm text-[#5b635e]">
            Nenhuma regra manual adicionada.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#eee7db]">
            {regras.map((regra, index) => (
              <li
                key={`${regra.de}-${regra.para}-${regra.tipo}-${regra.mutua}-${index}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      regra.tipo === "bloquear"
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {regra.tipo === "bloquear" ? "Obrigatória" : "Preferência"}
                  </span>
                  <span className="text-sm text-[#1f2421]">
                    {descreverRegra(regra, pessoas)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemover(index)}
                  className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(automaticas.responsaveis.length > 0 ||
        automaticas.nucleos.length > 0) && (
        <section className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f2] p-5">
          <h3 className="text-sm font-semibold text-[#1f2421]">
            Proteções automáticas do cadastro
          </h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[#5b635e]">
            {automaticas.responsaveis.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
            {automaticas.nucleos.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
