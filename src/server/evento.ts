import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { eventos, pessoasEvento, sorteios, paresSorteio } from "./db/schema";
import { local, pool, Falha } from "./base";
import { validarSorteio } from "../domain/sorteio/validar-sorteio.mjs";
import { gerarSorteio } from "../domain/sorteio/gerar.mjs";
import { pendente } from "./entrega";
type Pessoa = {
  id: string;
  nome: string;
  email: string;
  participa: boolean;
  responsavelId?: string;
  contatoId?: string;
  nucleoBloqueado?: string;
  crianca?: boolean;
  semEmailProprio?: boolean;
};
type Regra = { de: string; para: string; tipo: string; mutua?: boolean };
type Pedido = {
  acao: string;
  id: string;
  versao: number;
  nome: string;
  pessoas: Pessoa[];
  regras: Regra[];
  aceite: boolean;
  ids: string[];
  email: string;
  revisado: boolean;
};
const uuid = (s: string) =>
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s);
const endereco = (s: string) =>
  typeof s === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
function exigir(v: unknown, m: string, status = 400): asserts v {
  if (!v) throw new Falha(m, status);
}
export async function operar(dono: string, b: Partial<Pedido>) {
  const c = await pool.connect();
  const tx = drizzle(c);
  try {
    await c.query("begin");
    let id = b.id;
    if (b.acao === "criar") {
      exigir(
        typeof b.nome === "string" && b.nome.trim(),
        "Informe o nome do evento.",
      );
      id = randomUUID();
      await tx.insert(eventos).values({ id, dono, nome: b.nome.trim() });
    }
    exigir(id && uuid(id), "Evento indisponível.", 404);
    const v = (
      await c.query("select * from evento where id=$1 and dono=$2 for update", [
        id,
        dono,
      ])
    ).rows[0];
    exigir(v, "Evento indisponível.", 404);
    let sorteio = (
      await c.query("select id from sorteio where evento=$1", [id])
    ).rows[0]?.id;
    if (
      b.acao &&
      !["ler", "criar"].includes(b.acao) &&
      !(sorteio && b.acao === "confirmar")
    )
      exigir(
        b.versao === v.versao,
        "A lista mudou. Recarregue e revise novamente.",
        409,
      );
    if (b.acao === "editar") {
      exigir(!sorteio, "Sorteio já confirmado.", 409);
      exigir(
        Array.isArray(b.pessoas) && Array.isArray(b.regras),
        "Revise o cadastro.",
      );
      const porId = new Map(b.pessoas.map((p) => [p.id, p]));
      exigir(porId.size === b.pessoas.length, "Pessoa duplicada.");
      for (const p of b.pessoas) {
        exigir(
          uuid(p.id) &&
            p.nome?.trim() &&
            (p.email === "" || endereco(p.email)) &&
            typeof p.participa === "boolean",
          "Revise nome, e-mail e participação.",
        );
        if (p.responsavelId || p.crianca || p.semEmailProprio)
          exigir(
            b.pessoas.some(
              (a) =>
                a.id === p.responsavelId && !a.responsavelId && a.id !== p.id,
            ),
            "Selecione um responsável válido.",
          );
      }
      validarSorteio({
        participantes: b.pessoas.filter((p) => p.participa),
        regras: b.regras,
      });
      await tx.delete(pessoasEvento).where(eq(pessoasEvento.evento, id));
      if (b.pessoas.length)
        await tx.insert(pessoasEvento).values(
          b.pessoas.map((p) => ({
            evento: id,
            id: p.id,
            nome: p.nome.trim(),
            email: p.email.trim().toLowerCase(),
            participa: p.participa,
            responsavel: p.responsavelId || null,
            contatoId:
              p.contatoId &&
              p.contatoId !== p.id &&
              porId.get(p.contatoId)?.email.toLowerCase() ===
                p.email.toLowerCase()
                ? p.contatoId
                : null,
            nucleo: p.nucleoBloqueado || null,
            crianca: p.crianca === true,
            semEmailProprio: p.semEmailProprio === true,
          })),
        );
      v.regras = b.regras;
      v.versao++;
      await c.query("update evento set versao=$2,regras=$3 where id=$1", [
        id,
        v.versao,
        JSON.stringify(b.regras),
      ]);
    }
    const pessoas: Pessoa[] = (
      await c.query(
        'select id,nome,email,participa,crianca,sem_email_proprio as "semEmailProprio",responsavel as "responsavelId",contato_id as "contatoId",nucleo as "nucleoBloqueado" from pessoa where evento=$1 order by nome,id',
        [id],
      )
    ).rows;
    const participantes = pessoas.filter((p) => p.participa);
    const entrada = { participantes, regras: v.regras };
    const diagnostico = validarSorteio(entrada);
    if (b.acao === "confirmar" && !sorteio) {
      exigir(
        participantes.every((p) => endereco(p.email)),
        "Complete os endereços de entrega antes de confirmar.",
        409,
      );
      exigir(
        diagnostico.estado !== "impossivel",
        "A lista precisa de ajustes.",
        409,
      );
      exigir(
        diagnostico.estado === "possivel" || b.aceite === true,
        "Aceite as preferências desta versão.",
        409,
      );
      const minimo = diagnostico.minimoDeParesIndesejados;
      const pares = gerarSorteio(entrada, minimo);
      sorteio = randomUUID();
      await c.query("update evento set atualizado_em=now() where id=$1", [id]);
      await tx.insert(sorteios).values({
        id: sorteio,
        evento: id,
        versao: v.versao,
        minimo,
        aceite: b.aceite === true,
      });
      await tx.insert(paresSorteio).values(
        pares.map((par) => ({
          evento: id,
          sorteio,
          doador: par.de,
          recebedor: par.para,
        })),
      );
      for (const par of pares) {
        const p = participantes.find((p) => p.id === par.de)!;
        await pendente(c, sorteio, p.id, p.email, p.nome, true);
      }
    }
    if (b.acao === "corrigir") {
      exigir(
        sorteio && endereco(b.email!) && Array.isArray(b.ids) && b.ids.length,
        "Selecione as inscrições e informe o novo endereço.",
      );
      const afetados = b.ids.map((i) => participantes.find((p) => p.id === i));
      exigir(
        afetados.every(Boolean) &&
          new Set(afetados.map((p) => p?.email)).size === 1 &&
          new Set(b.ids).size === b.ids.length,
        "Selecione inscrições do mesmo endereço.",
      );
      for (const pessoa of afetados) {
        const p = pessoa!;
        p.email = b.email!.trim().toLowerCase();
        await c.query(
          "update pessoa set email=$3, contato_id=null where evento=$1 and id=$2",
          [id, p.id, p.email],
        );
        await c.query(
          "update entrega set revogada=true,conteudo=null where sorteio=$1 and doador=$2 and not revogada",
          [sorteio, p.id],
        );
        await pendente(c, sorteio, p.id, p.email, p.nome, false);
      }
      v.versao++;
      await c.query("update evento set versao=$2 where id=$1", [id, v.versao]);
    }
    if (b.acao === "retomar" && b.revisado !== undefined) {
      exigir(typeof b.revisado === "boolean", "Confirme a revisão dos envios.");
      if (b.revisado) {
        exigir(sorteio, "Confirme o sorteio antes de retomar.", 409);
        const liberadas = await c.query(
          `update entrega set estado='pendente',primeira=null,reserva=null,ate=null,
           erro_codigo=null,erro_etapa=null,revisada_em=now(),revisada_por=$2
           where sorteio=$1 and estado='verificar' and not revogada
           and conteudo is not null and validade>now() and (ate is null or ate<now())`,
          [sorteio, dono],
        );
        if (liberadas.rowCount) {
          // A versão impede que a mesma autorização seja repetida por concorrência/replay.
          v.versao++;
          await c.query(
            "update evento set versao=$2,atualizado_em=now() where id=$1",
            [id, v.versao],
          );
        }
      }
    }
    const entregas = (
      await c.query(
        'select doador as "pessoaId",estado,erro_codigo as "erroCodigo" from entrega where sorteio=$1 and not revogada',
        [sorteio],
      )
    ).rows;
    await c.query("commit");
    return {
      id,
      nome: v.nome,
      versao: v.versao,
      regras: v.regras,
      pessoas,
      diagnostico,
      confirmado: !!sorteio,
      entregas,
      local,
    };
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
