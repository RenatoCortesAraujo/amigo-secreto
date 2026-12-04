import { resposta } from "../../../server/base";
import { destinatarioAutorizado } from "../../../server/email-teste";
import { montarEnvelope } from "../../../server/envelope";

export async function POST(req: Request) {
  const base = process.env.BETTER_AUTH_URL;
  if (!base || req.headers.get("origin") !== new URL(base).origin)
    return resposta({ erro: "Origem não autorizada." }, 403);

  const email = await destinatarioAutorizado();
  if (!email) return resposta({ erro: "Teste indisponível para este perfil." }, 403);

  const emailjs = {
    serviceId: process.env.EMAILJS_SERVICE_ID?.trim(),
    templateId: process.env.EMAILJS_TEMPLATE_ID?.trim(),
    publicKey: process.env.EMAILJS_PUBLIC_KEY?.trim(),
    privateKey: process.env.EMAILJS_PRIVATE_KEY?.trim(),
  };
  if (
    !emailjs.serviceId ||
    !emailjs.templateId ||
    !emailjs.publicKey ||
    !emailjs.privateKey
  )
    return resposta({ erro: "Configure as variáveis do EmailJS no servidor." }, 503);

  const demo = new URL("/#exemplo-familia", base).href;
  try {
    const envelope = montarEnvelope("Renato", demo, true);
    const response = await fetch(
      "https://api.emailjs.com/api/v1.0/email/send",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: emailjs.serviceId,
          template_id: emailjs.templateId,
          user_id: emailjs.publicKey,
          accessToken: emailjs.privateKey,
          template_params: {
            to_email: email,
            assunto: "Renato, seu envelope de teste chegou!",
            html: envelope.html,
            text: envelope.text,
          },
        }),
      },
    );
    if (!response.ok)
      return resposta({ erro: "O EmailJS recusou o envio. Confira o serviço, o modelo e as credenciais no painel do EmailJS." }, 502);
    return resposta({ id: "emailjs" });
  } catch {
    return resposta({ erro: "Não foi possível confirmar o envio. Consulte o histórico do EmailJS." }, 502);
  }
}
