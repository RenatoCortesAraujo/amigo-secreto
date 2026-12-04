import { sql } from "drizzle-orm";
import {
  db,
  organizador,
  erro,
  resposta,
  local,
  corpo,
  Falha,
} from "../../../server/base";
import { operar } from "../../../server/evento";
import { enviar } from "../../../server/entrega";

export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const owner = await organizador(),
      id = new URL(req.url).searchParams.get("id");
    if (id)
      return resposta({
        ...(await operar(owner.id, { id })),
        organizador: owner.nome,
      });
    return resposta({
      eventos: (
        await db.execute(
          sql`select v.id,v.nome,v.atualizado_em as "atualizadoEm",
             (select count(*)::int from pessoa p where p.evento=v.id and p.participa) as participantes,
             exists(select 1 from sorteio s where s.evento=v.id) as confirmado
             from evento v where v.dono=${owner.id} order by v.atualizado_em desc,v.id`,
        )
      ).rows,
      local,
      organizador: owner.nome,
    });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(req: Request) {
  try {
    const owner = await organizador(),
      b = await corpo(req);
    if (
      !["criar", "editar", "confirmar", "retomar", "corrigir"].includes(b.acao)
    )
      throw new Falha("Ação inválida.");
    const painel = await operar(owner.id, b);
    if (["confirmar", "retomar", "corrigir"].includes(b.acao)) {
      await enviar(painel.id);
      return resposta({
        ...(await operar(owner.id, { id: painel.id })),
        organizador: owner.nome,
      });
    }
    return resposta({ ...painel, organizador: owner.nome });
  } catch (e) {
    return erro(e);
  }
}
