import { createDecipheriv } from "node:crypto";

type Ambiente = Record<string, string | undefined>;
export type Convite = { assunto: string; link: string };

export class FalhaEmail extends Error {
  codigo: string;
  etapa: string;
  incerta: boolean;
  constructor(codigo: string, etapa: string, incerta = false) {
    super(codigo);
    this.codigo = codigo;
    this.etapa = etapa;
    this.incerta = incerta;
  }
}

export function chaveEntrega(env: Ambiente = process.env) {
  const valor = env.DELIVERY_KEY?.trim();
  if (!valor || !/^[a-f0-9]{64}$/i.test(valor))
    throw new FalhaEmail("CHAVE_INVALIDA", "configuracao");
  return Buffer.from(valor, "hex");
}

export function configurarEmailJS(env: Ambiente = process.env) {
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "production")
    throw new FalhaEmail("AMBIENTE_BLOQUEADO", "configuracao");
  const nomes = [
    "EMAILJS_SERVICE_ID",
    "EMAILJS_TEMPLATE_ID",
    "EMAILJS_PUBLIC_KEY",
    "EMAILJS_PRIVATE_KEY",
  ] as const;
  const valores = nomes.map((nome) => env[nome]?.trim());
  if (valores.some((valor) => !valor || /[\s"']/.test(valor)))
    throw new FalhaEmail("CONFIGURACAO_EMAILJS", "configuracao");
  return {
    serviceId: valores[0]!,
    templateId: valores[1]!,
    publicKey: valores[2]!,
    privateKey: valores[3]!,
  };
}

export function abrirConvite(
  conteudo: string,
  env: Ambiente = process.env,
): Convite {
  const chave = chaveEntrega(env);
  let mensagem;
  try {
    const bytes = Buffer.from(conteudo, "base64");
    if (bytes.length < 29) throw new Error();
    const cipher = createDecipheriv(
      "aes-256-gcm",
      chave,
      bytes.subarray(0, 12),
    );
    cipher.setAuthTag(bytes.subarray(12, 28));
    mensagem = JSON.parse(
      Buffer.concat([
        cipher.update(bytes.subarray(28)),
        cipher.final(),
      ]).toString("utf8"),
    );
  } catch {
    throw new FalhaEmail("ENVELOPE_CRIPTOGRAFIA", "envelope");
  }
  if (
    typeof mensagem?.assunto !== "string" ||
    typeof mensagem?.link !== "string"
  )
    throw new FalhaEmail("ENVELOPE_INVALIDO", "envelope");
  return mensagem;
}

export function validarLink(
  link: string,
  base: string | undefined,
  teste = false,
) {
  try {
    const origem = new URL(base || "");
    const destino = new URL(link);
    if (
      origem.protocol !== "https:" ||
      origem.username ||
      origem.password ||
      destino.origin !== origem.origin ||
      destino.username ||
      destino.password ||
      destino.search ||
      (teste
        ? destino.pathname !== "/"
        : destino.pathname !== "/revelar" || !/^#[\w-]{43}$/.test(destino.hash))
    )
      throw new Error();
  } catch {
    throw new FalhaEmail("LINK_INVALIDO", "envelope");
  }
}

export async function enviarEmailJS(
  mensagem: Convite,
  email: string,
  env: Ambiente = process.env,
  teste = false,
) {
  const config = configurarEmailJS(env);
  validarLink(mensagem.link, env.BETTER_AUTH_URL, teste);
  let response: Response;
  try {
    response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        service_id: config.serviceId,
        template_id: config.templateId,
        user_id: config.publicKey,
        accessToken: config.privateKey,
        template_params: {
          to_email: email,
          assunto: mensagem.assunto,
          nome: mensagem.assunto.replace(/^Amigo secreto de /, ""),
          link: mensagem.link,
        },
      }),
    });
  } catch {
    throw new FalhaEmail("RESPOSTA_INCERTA", "provedor", true);
  }
  if (response.ok) return;
  // Classificar em mem�ria e descartar o texto, que pode incluir dados privados.
  let detalhe = "";
  try {
    detalhe = (await response.text()).slice(0, 4096).toLowerCase();
  } catch {}
  if (/non.browser|server.side|server side/.test(detalhe))
    throw new FalhaEmail("EMAILJS_SERVIDOR_BLOQUEADO", "provedor");
  if (/gmail|authentication|invalid_grant|insufficient.*scope/.test(detalhe))
    throw new FalhaEmail("GMAIL_CONEXAO", "provedor");
  if (/template/.test(detalhe))
    throw new FalhaEmail("EMAILJS_TEMPLATE", "provedor");
  if (response.status === 401 || response.status === 403)
    throw new FalhaEmail("EMAILJS_CREDENCIAIS", "provedor");
  if (response.status === 429)
    throw new FalhaEmail("EMAILJS_LIMITE", "provedor");
  throw new FalhaEmail("EMAILJS_RECUSADO", "provedor", response.status >= 500);
}

export function falhaSegura(erro: unknown, etapa = "interno", incerta = false) {
  return erro instanceof FalhaEmail
    ? erro
    : new FalhaEmail("FALHA_INTERNA", etapa, incerta);
}

export { mensagensErro } from "../app/_lib/erros-email.mjs";
