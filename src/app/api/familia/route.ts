import { sql } from "drizzle-orm";
import {
  db,
  dono,
  erro,
  resposta,
  local,
  corpo,
  Falha,
} from "../../../server/base";
import { operar } from "../../../server/evento";
import { enviar } from "../../../server/entrega";
export async function GET(req: Request) {
  try {
    const owner = await dono(),
      id = new URL(req.url).searchParams.get("id");
    if (id) return resposta(await operar(owner, { id }));
    return resposta({
      eventos: (
        await db.execute(
          sql`select id,nome from evento where dono=${owner} order by nome`,
        )
      ).rows,
      local,
    });
  } catch (e) {
    return erro(e);
  }
}
export async function POST(req: Request) {
  try {
    const owner = await dono(),
      b = await corpo(req);
    if (
      !["criar", "editar", "confirmar", "retomar", "corrigir"].includes(b.acao)
    )
      throw new Falha("Ação inválida.");
    const painel = await operar(owner, b);
    if (["confirmar", "retomar", "corrigir"].includes(b.acao)) {
      await enviar(painel.id);
      return resposta(await operar(owner, { id: painel.id }));
    }
    return resposta(painel);
  } catch (e) {
    return erro(e);
  }
}
