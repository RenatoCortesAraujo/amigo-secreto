import { dono, local, pool, resposta, erro } from "../../../server/base";
export async function GET(req: Request) {
  try {
    if (!local) return resposta({}, 404);
    const id = new URL(req.url).searchParams.get("id"),
      owner = await dono();
    if (
      !(
        await pool.query("select 1 from evento where id=$1 and dono=$2", [
          id,
          owner,
        ])
      ).rowCount
    )
      return resposta({}, 404);
    const r = await pool.query(
      "select c.assunto,c.email,c.link from caixa c join entrega e on e.id=c.entrega join sorteio s on s.id=e.sorteio where s.evento=$1",
      [id],
    );
    return resposta({ mensagens: r.rows });
  } catch (e) {
    return erro(e);
  }
}
