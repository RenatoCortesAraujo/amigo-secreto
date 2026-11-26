import { corpo, erro, pool, resposta } from "../../../server/base";
import { digest } from "../../../server/entrega";
export async function POST(req: Request) {
  try {
    const { token, envelope } = await corpo(req);
    if (typeof token !== "string" || token.length !== 43)
      return resposta({ erro: "Link inválido ou expirado." }, 404);
    const r = await pool.query(
      envelope === true
        ? `select a.nome doador,v.nome evento from entrega e
           join sorteio s on s.id=e.sorteio join evento v on v.id=s.evento
           join pessoa a on a.evento=v.id and a.id=e.doador
           where e.hash=$1 and not e.revogada and e.validade>now()`
        : `select a.nome doador,b.nome recebedor,v.nome evento from entrega e join par p using(sorteio,doador) join evento v on v.id=p.evento join pessoa a on a.evento=p.evento and a.id=p.doador join pessoa b on b.evento=p.evento and b.id=p.recebedor where hash=$1 and not revogada and validade>now()`,
      [digest(token)],
    );
    return r.rowCount
      ? resposta(r.rows[0])
      : resposta({ erro: "Link inválido ou expirado." }, 404);
  } catch (e) {
    return erro(e);
  }
}
