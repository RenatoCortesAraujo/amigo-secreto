import { organizador, pool, resposta, erro } from "../../../server/base";
import {
  abrirConvite,
  chaveEntrega,
  configurarEmailJS,
  falhaSegura,
} from "../../../server/emailjs";

// Somente leitura: n�o consulta o EmailJS nem altera sorteios, links ou entregas.
export async function GET() {
  try {
    const owner = await organizador();
    const configuracao: string[] = [];
    try {
      chaveEntrega();
    } catch (e) {
      configuracao.push(falhaSegura(e).codigo);
    }
    try {
      configurarEmailJS();
    } catch (e) {
      configuracao.push(falhaSegura(e).codigo);
    }
    const { rows } = await pool.query(
      `select e.conteudo from entrega e join sorteio s on s.id=e.sorteio join evento v on v.id=s.evento where v.dono=$1 and not e.revogada and e.conteudo is not null`,
      [owner.id],
    );
    const envelopes: Record<string, number> = {};
    for (const e of rows) {
      let codigo = "ENVELOPE_OK";
      try {
        abrirConvite(e.conteudo);
      } catch (erro) {
        codigo = falhaSegura(erro).codigo;
      }
      envelopes[codigo] = (envelopes[codigo] || 0) + 1;
    }
    return resposta({
      provedor: "emailjs",
      configuracao,
      envelopes,
      pendentes: rows.length,
    });
  } catch (e) {
    return erro(e);
  }
}
