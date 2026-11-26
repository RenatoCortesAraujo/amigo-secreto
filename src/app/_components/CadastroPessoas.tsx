"use client";

import { useState } from "react";
import { agruparPorEmail } from "../_lib/regras-texto";
import { emailValido, gerarUuid, type Pessoa } from "../_lib/types";

interface CadastroPessoasProps {
  pessoas: Pessoa[];
  onChange: (novasPessoas: Pessoa[]) => void;
}

type PapelCadastro = "adulto" | "dependente" | "responsavel_apenas";

export default function CadastroPessoas({
  pessoas,
  onChange,
}: CadastroPessoasProps) {
  const [papel, setPapel] = useState<PapelCadastro>("adulto");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [responsavelId, setResponsavelId] = useState("");
  const [crianca, setCrianca] = useState(false);
  const [semEmailProprio, setSemEmailProprio] = useState(true);
  const [nucleoBloqueado, setNucleoBloqueado] = useState("");
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const possiveisResponsaveis = pessoas.filter((p) => !p.responsavelId);
  const nucleosExistentes = Array.from(
    new Set(
      pessoas
        .map((p) => p.nucleoBloqueado?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  );

  const participantes = pessoas.filter((p) => p.participa);
  const responsaveisApenas = pessoas.filter((p) => !p.participa);
  const gruposEmail = agruparPorEmail(participantes);

  function limparFormulario() {
    setNome("");
    setEmail("");
    setResponsavelId("");
    setCrianca(false);
    setSemEmailProprio(true);
    setNucleoBloqueado("");
    setErroForm(null);
    setEditandoId(null);
  }

  function handleSelecionarPapel(novoPapel: PapelCadastro) {
    setPapel(novoPapel);
    setErroForm(null);
    if (novoPapel !== "dependente") {
      setResponsavelId("");
      setCrianca(false);
      setSemEmailProprio(false);
    } else {
      setSemEmailProprio(true);
      if (possiveisResponsaveis.length > 0 && !responsavelId) {
        const primeiro = possiveisResponsaveis[0];
        setResponsavelId(primeiro.id);
        if (!email.trim()) {
          setEmail(primeiro.email);
        }
      }
    }
  }

  function handleSelecionarResponsavel(novoRespId: string) {
    const anterior = pessoas.find((p) => p.id === responsavelId);
    const novo = pessoas.find((p) => p.id === novoRespId);
    setResponsavelId(novoRespId);
    if (novo) {
      const emailAtual = email.trim();
      if (!emailAtual || (anterior && emailAtual === anterior.email.trim())) {
        setEmail(novo.email);
      }
    }
  }

  function handleIniciarEdicao(pessoa: Pessoa) {
    setEditandoId(pessoa.id);
    setNome(pessoa.nome);
    setEmail(pessoa.email);
    setNucleoBloqueado(pessoa.nucleoBloqueado ?? "");
    if (!pessoa.participa) {
      setPapel("responsavel_apenas");
      setResponsavelId("");
      setCrianca(false);
      setSemEmailProprio(false);
    } else if (pessoa.responsavelId) {
      setPapel("dependente");
      setResponsavelId(pessoa.responsavelId);
      setCrianca(Boolean(pessoa.crianca));
      setSemEmailProprio(Boolean(pessoa.semEmailProprio));
    } else {
      setPapel("adulto");
      setResponsavelId("");
      setCrianca(false);
      setSemEmailProprio(false);
    }
    setErroForm(null);
  }

  function handleSalvarPessoa(e: React.FormEvent) {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();
    const nucleoLimpo = nucleoBloqueado.trim();

    if (!nomeLimpo) {
      setErroForm("Informe o nome da pessoa.");
      return;
    }

    if (papel === "dependente") {
      if (!responsavelId) {
        setErroForm(
          "Selecione o responsável por este dependente (mesmo que o e-mail ainda seja ajustado).",
        );
        return;
      }
      if (editandoId && responsavelId === editandoId) {
        setErroForm("Uma pessoa não pode ser responsável por si mesma.");
        return;
      }
    }

    const resp = pessoas.find((p) => p.id === responsavelId);
    const emailFinal =
      emailLimpo || (papel === "dependente" && resp ? resp.email.trim() : "");

    if (!emailFinal || !emailValido(emailFinal)) {
      setErroForm("Informe um endereço de e-mail válido para entrega.");
      return;
    }

    const novaPessoa: Pessoa = {
      id: editandoId ?? gerarUuid(),
      nome: nomeLimpo,
      email: emailFinal,
      participa: papel !== "responsavel_apenas",
    };

    if (papel === "dependente") {
      novaPessoa.responsavelId = responsavelId;
      if (crianca) novaPessoa.crianca = true;
      if (semEmailProprio) novaPessoa.semEmailProprio = true;
    }

    if (nucleoLimpo && novaPessoa.participa) {
      novaPessoa.nucleoBloqueado = nucleoLimpo;
    }

    if (editandoId) {
      if(novaPessoa.responsavelId && pessoas.some(p=>p.responsavelId===editandoId)){
        setErroForm("Altere o responsável dos dependentes antes de mudar este cadastro.");
        return;
      }
      onChange(pessoas.map(p=>p.id===editandoId ? novaPessoa : p));
    } else {
      onChange([...pessoas, novaPessoa]);
    }

    limparFormulario();
  }

  function handleRemover(id: string) {
    if(pessoas.some(p=>p.responsavelId===id)){
      setErroForm("Altere o responsável dos dependentes antes de remover esta pessoa.");
      return;
    }
    onChange(pessoas.filter(p=>p.id!==id));
    if (editandoId === id) limparFormulario();
  }

  function nomeDoResponsavel(respId?: string | null): string | null {
    if (!respId) return null;
    return pessoas.find((p) => p.id === respId)?.nome ?? "Responsável removido";
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">
            Participantes no sorteio
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1b4d3e]">
            {participantes.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">
            Endereços de entrega
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1f2421]">
            {gruposEmail.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4">
          <p className="text-xs font-medium text-[#5b635e]">
            Responsáveis fora do sorteio
          </p>
          <p className="mt-1 text-2xl font-bold text-[#5b635e]">
            {responsaveisApenas.length}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#1f2421]">
            {editandoId ? "Editar pessoa" : "Adicionar pessoa"}
          </h2>
          {editandoId && (
            <button
              type="button"
              onClick={limparFormulario}
              className="cursor-pointer text-xs font-semibold text-[#c2412d] hover:underline"
            >
              Cancelar edição
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Tipo de cadastro">
          <button
            type="button"
            onClick={() => handleSelecionarPapel("adulto")}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-sm transition ${
              papel === "adulto"
                ? "border-[#1b4d3e] bg-[#1b4d3e]/10 font-semibold text-[#13382d]"
                : "border-[#e6dfd3] bg-[#faf7f2] text-[#5b635e] hover:bg-[#f2ece1]"
            }`}
          >
            <div>Adulto participante</div>
            <div className="mt-0.5 text-xs font-normal opacity-80">
              Entra no sorteio com contato próprio
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelecionarPapel("dependente")}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-sm transition ${
              papel === "dependente"
                ? "border-[#1b4d3e] bg-[#1b4d3e]/10 font-semibold text-[#13382d]"
                : "border-[#e6dfd3] bg-[#faf7f2] text-[#5b635e] hover:bg-[#f2ece1]"
            }`}
          >
            <div>Dependente</div>
            <div className="mt-0.5 text-xs font-normal opacity-80">
              Criança ou sem e-mail próprio
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelecionarPapel("responsavel_apenas")}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-sm transition ${
              papel === "responsavel_apenas"
                ? "border-[#1b4d3e] bg-[#1b4d3e]/10 font-semibold text-[#13382d]"
                : "border-[#e6dfd3] bg-[#faf7f2] text-[#5b635e] hover:bg-[#f2ece1]"
            }`}
          >
            <div>Responsável (só recebe)</div>
            <div className="mt-0.5 text-xs font-normal opacity-80">
              Fica fora do sorteio, recebe pelos filhos
            </div>
          </button>
        </div>

        {erroForm && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800"
          >
            {erroForm}
          </div>
        )}

        <form onSubmit={handleSalvarPessoa} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="pessoa-nome"
              className="block text-sm font-medium text-[#1f2421]"
            >
              Nome de exibição
            </label>
            <input
              id="pessoa-nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Ana, Bia ou Clara"
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
            />
          </div>

          {papel === "dependente" && (
            <div>
              <label
                htmlFor="pessoa-responsavel"
                className="block text-sm font-medium text-[#1f2421]"
              >
                Responsável pela participação
              </label>
              {possiveisResponsaveis.filter((r) => r.id !== editandoId).length ===
              0 ? (
                <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Cadastre primeiro um adulto participante ou um responsável que
                  só recebe mensagens para poder vincular dependentes.
                </p>
              ) : (
                <select
                  id="pessoa-responsavel"
                  value={responsavelId}
                  onChange={(e) => handleSelecionarResponsavel(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
                >
                  <option value="">Selecione o responsável...</option>
                  {possiveisResponsaveis
                    .filter((r) => r.id !== editandoId)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nome} ({r.participa ? "participante" : "só recebe"})
                      </option>
                    ))}
                </select>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="pessoa-email"
              className="block text-sm font-medium text-[#1f2421]"
            >
              {papel === "dependente"
                ? "E-mail que receberá o resultado (padrão: do responsável)"
                : "E-mail que receberá o resultado"}
            </label>
            <input
              id="pessoa-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@exemplo.com"
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
            />
          </div>

          {papel !== "responsavel_apenas" && (
            <div>
              <label
                htmlFor="pessoa-nucleo"
                className="block text-sm font-medium text-[#1f2421]"
              >
                Núcleo familiar com bloqueio adicional (opcional)
              </label>
              <input
                id="pessoa-nucleo"
                type="text"
                list="nucleos-existentes"
                value={nucleoBloqueado}
                onChange={(e) => setNucleoBloqueado(e.target.value)}
                placeholder="Ex.: Casa dos avós"
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d6cec0] bg-[#faf7f2] px-3.5 py-2 text-sm text-[#1f2421] focus:border-[#1b4d3e] focus:bg-white focus:outline-none"
              />
              <datalist id="nucleos-existentes">
                {nucleosExistentes.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>
          )}

          {papel === "dependente" && (
            <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#1f2421]">
                <input
                  type="checkbox"
                  checked={crianca}
                  onChange={(e) => setCrianca(e.target.checked)}
                  className="h-4 w-4 accent-[#1b4d3e]"
                />
                <span>Criança</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#1f2421]">
                <input
                  type="checkbox"
                  checked={semEmailProprio}
                  onChange={(e) => setSemEmailProprio(e.target.checked)}
                  className="h-4 w-4 accent-[#1b4d3e]"
                />
                <span>Sem e-mail próprio</span>
              </label>
              <span className="text-xs text-[#5b635e]">
                Dependentes do mesmo responsável são bloqueados automaticamente
                entre si e com o responsável (se participante).
              </span>
            </div>
          )}

          <div className="flex items-center justify-end sm:col-span-2">
            <button
              type="submit"
              className="min-h-[42px] cursor-pointer rounded-xl bg-[#1b4d3e] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#13382d]"
            >
              {editandoId ? "Atualizar pessoa" : "Adicionar à lista"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold text-[#1f2421]">
          Pessoas cadastradas ({pessoas.length})
        </h3>

        {pessoas.length === 0 ? (
          <p className="mt-3 text-sm text-[#5b635e]">
            Nenhuma pessoa cadastrada ainda. Adicione os adultos e dependentes
            acima.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#eee7db]">
            {pessoas.map((p) => {
              const respNome = nomeDoResponsavel(p.responsavelId);
              return (
                <li
                  key={p.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#1f2421]">
                        {p.nome}
                      </span>
                      {!p.participa && (
                        <span className="rounded-full border border-[#d6cec0] bg-[#faf7f2] px-2.5 py-0.5 text-xs font-medium text-[#5b635e]">
                          Só recebe mensagens
                        </span>
                      )}
                      {p.participa && p.responsavelId && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          Dependente de {respNome}
                        </span>
                      )}
                      {p.participa &&
                        !p.responsavelId &&
                        (p.crianca || p.semEmailProprio) && (
                          <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                            Falta selecionar um responsável
                          </span>
                        )}
                      {p.nucleoBloqueado && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                          Núcleo: {p.nucleoBloqueado}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5b635e]">
                      Entrega:{" "}
                      <span className="font-medium text-[#1f2421]">
                        {p.email}
                      </span>
                      {p.crianca ? " • Criança" : ""}
                      {p.semEmailProprio ? " • Sem e-mail próprio" : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleIniciarEdicao(p)}
                      className="cursor-pointer rounded-lg border border-[#e6dfd3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2421] transition hover:bg-[#faf7f2]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemover(p.id)}
                      className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                    >
                      Remover
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {gruposEmail.length > 0 && (
        <section className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f2] p-5">
          <h3 className="text-sm font-semibold text-[#1f2421]">
            Resumo de mensagens por caixa de e-mail ({participantes.length}{" "}
            {participantes.length === 1 ? "pessoa" : "pessoas"} em{" "}
            {gruposEmail.length}{" "}
            {gruposEmail.length === 1 ? "endereço" : "endereços"})
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {gruposEmail.map((g) => (
              <li
                key={g.email}
                className="rounded-xl border border-[#e6dfd3] bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="font-semibold text-[#1f2421]">{g.email}</div>
                <div className="mt-0.5 text-[#5b635e]">
                  {g.participantes.length}{" "}
                  {g.participantes.length === 1 ? "mensagem" : "mensagens"}:{" "}
                  {g.participantes.map((x) => x.nome).join(", ")}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
