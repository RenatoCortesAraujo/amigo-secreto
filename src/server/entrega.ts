import { montarEnvelope } from "./envelope";
import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import type { PoolClient } from "pg";
import { pool, local } from "./base";

export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");

function chave() {
  return Buffer.from(process.env.DELIVERY_KEY!, "hex");
}

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function pendente(
  c: PoolClient,
  sorteio: string,
  doador: string,
  email: string,
  nome: string,
  inicial: boolean,
) {
  const token = randomBytes(32).toString("base64url");
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", chave(), iv);
  const mensagem = {
    assunto: "Amigo secreto de " + nome,
    link: new URL("/revelar#" + token, process.env.BETTER_AUTH_URL).href,
  };
  const bytes = Buffer.concat([
    cipher.update(JSON.stringify(mensagem), "utf8"),
    cipher.final(),
  ]);
  const conteudo = Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString(
    "base64",
  );
  await c.query(
    "insert into entrega(sorteio,doador,email,hash,conteudo,inicial) values ($1,$2,$3,$4,$5,$6)",
    [sorteio, doador, email, digest(token), conteudo, inicial],
  );
}

export async function enviar(evento: string) {
  // Um lock global serializa chamadas simultâneas e respeita 1 envio por segundo.
  const lock = await pool.connect();
  let bloqueado = false;
  try {
    await lock.query("select pg_advisory_lock(627255)");
    bloqueado = true;

    const reserva = randomBytes(16).toString("hex");
    const incertas = await pool.query(
      `update entrega e set estado='verificar' from sorteio s where s.id=e.sorteio and s.evento=$1 and estado <> 'verificar' and not revogada and conteudo is not null and primeira < now()-interval '23 hours' and (ate is null or ate<now())`,
      [evento],
    );
    const { rows } = await pool.query(
      `update entrega set reserva=$2,ate=now()+interval '3 minutes',primeira=coalesce(primeira,now()) where id in
 (select e.id from entrega e join sorteio s on s.id=e.sorteio where s.evento=$1 and not revogada and estado in ('pendente','falha') and (ate is null or ate<now()) order by e.id limit 12 for update of e skip locked) returning *`,
      [evento, reserva],
    );

    for (let i = 0; i < rows.length; i++) {
      const e = rows[i];
      try {
        if (i > 0) await esperar(1100);
        const bytes = Buffer.from(e.conteudo, "base64");
        const cipher = createDecipheriv(
          "aes-256-gcm",
          chave(),
          bytes.subarray(0, 12),
        );
        cipher.setAuthTag(bytes.subarray(12, 28));
        const mensagem = JSON.parse(
          Buffer.concat([
            cipher.update(bytes.subarray(28)),
            cipher.final(),
          ]).toString(),
        );
        let ref = e.id;
        if (local) {
          if (process.env.LOCAL_MAIL_FAIL === "true") throw Error();
          await pool.query(
            "insert into caixa values($1,$2,$3,$4) on conflict do nothing",
            [e.id, mensagem.assunto, e.email, mensagem.link],
          );
        } else {
          if (process.env.VERCEL_ENV === "preview")
            throw Error("Preview sem envio externo.");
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
            throw Error("Configure as variáveis do EmailJS.");
          const envelope = montarEnvelope(
            mensagem.assunto.replace(/^Amigo secreto de /, ""),
            mensagem.link,
          );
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
                  to_email: e.email,
                  assunto: mensagem.assunto,
                  html: envelope.html,
                  text: envelope.text,
                },
              }),
            },
          );
          if (!response.ok) throw Error("EmailJS recusou o envio.");
          ref = e.id;
        }
        await pool.query(
          "update entrega set estado='aceito',conteudo=null,provedor=$3,ate=null where id=$1 and reserva=$2",
          [e.id, reserva, ref],
        );
      } catch {
        await pool.query(
          "update entrega set estado='falha',ate=null where id=$1 and reserva=$2",
          [e.id, reserva],
        );
      }
    }

    if (rows.length || incertas.rowCount) {
      await pool.query("update evento set atualizado_em=now() where id=$1", [
        evento,
      ]);
    }
  } finally {
    try {
      if (bloqueado) await lock.query("select pg_advisory_unlock(627255)");
    } finally {
      lock.release();
    }
  }
}
