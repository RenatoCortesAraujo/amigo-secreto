import { randomBytes } from "node:crypto";
import { pool, resposta } from "../../../server/base";
import { destinatarioAutorizado } from "../../../server/email-teste";
import {
  enviarEmailJS,
  falhaSegura,
  mensagensErro,
} from "../../../server/emailjs";

export async function POST(req: Request) {
  const base = process.env.BETTER_AUTH_URL;
  if (!base || req.headers.get("origin") !== new URL(base).origin)
    return resposta({ erro: "Origem não autorizada." }, 403);
  const email = await destinatarioAutorizado();
  if (!email)
    return resposta({ erro: "Teste indisponível para este perfil." }, 403);
  const reserva = randomBytes(16).toString("hex");
  const lease = await pool.query(
    "update transporte_email set reserva=$1,ate=now()+interval '30 seconds' where id=1 and (ate is null or ate<now()) and proximo<=now() returning id",
    [reserva],
  );
  if (!lease.rowCount)
    return resposta(
      { erro: "Há outro envio em andamento. Aguarde antes de testar." },
      429,
    );
  try {
    await enviarEmailJS(
      {
        assunto: "Amigo secreto de Teste sem sorteio",
        link: new URL("/#exemplo-familia", base).href,
      },
      email,
      process.env,
      true,
    );
    return resposta({ id: "emailjs" });
  } catch (erro) {
    const falha = falhaSegura(erro);
    console.error(
      JSON.stringify({
        tipo: "teste_email",
        codigo: falha.codigo,
        etapa: falha.etapa,
      }),
    );
    return resposta(
      { erro: mensagensErro[falha.codigo], codigo: falha.codigo },
      502,
    );
  } finally {
    await pool.query(
      "update transporte_email set ate=null,reserva=null,proximo=now()+interval '1100 milliseconds' where id=1 and reserva=$1",
      [reserva],
    );
  }
}
