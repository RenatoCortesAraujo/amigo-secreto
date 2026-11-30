import { Resend } from "resend";
import { resposta } from "../../../server/base";
import { destinatarioAutorizado } from "../../../server/email-teste";
import { montarEnvelope } from "../../../server/envelope";

export async function POST(req: Request) {
  const base = process.env.BETTER_AUTH_URL;
  if (!base || req.headers.get("origin") !== new URL(base).origin)
    return resposta({ erro: "Origem não autorizada." }, 403);
  const email = await destinatarioAutorizado();
  if (!email) return resposta({ erro: "Teste indisponível para este perfil." }, 403);
  const chave = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!chave || !from) return resposta({ erro: "Configure RESEND_API_KEY e EMAIL_FROM no servidor." }, 503);
  const demo = new URL("/#exemplo-familia", base).href;
  try {
    const { data, error } = await new Resend(chave).emails.send({
      from, to: email, subject: "Renato, seu envelope de teste chegou!",
      ...montarEnvelope("Renato", demo, true),
    }, { idempotencyKey: `email-teste-${new Date().toISOString().slice(0,16)}` });
    if (error || !data?.id) return resposta({ erro: "O Resend recusou o envio. Confira a chave, o remetente e o destinatário no painel do Resend." }, 502);
    return resposta({ id: data.id });
  } catch {
    return resposta({ erro: "Não foi possível confirmar o envio. Consulte o histórico do Resend." }, 502);
  }
}
