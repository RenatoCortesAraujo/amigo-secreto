import { montarEnvelope } from "./envelope";
import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { Resend } from "resend";
import type { PoolClient } from "pg";
import { pool, local } from "./base";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
function chave() {
  return Buffer.from(process.env.DELIVERY_KEY!, "hex");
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
    remetente: process.env.EMAIL_FROM,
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
  await Promise.all(
    rows.map(async (e) => {
      try {
        const bytes = Buffer.from(e.conteudo, "base64"),
          cipher = createDecipheriv(
            "aes-256-gcm",
            chave(),
            bytes.subarray(0, 12),
          );
        cipher.setAuthTag(bytes.subarray(12, 28));
        const m = JSON.parse(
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
            [e.id, m.assunto, e.email, m.link],
          );
        } else {
          if (process.env.VERCEL_ENV === "preview")
            throw Error("Preview sem envio externo.");
          const permitido = process.env.RESEND_TEST_RECIPIENT?.trim().toLowerCase();
          if (permitido && e.email.trim().toLowerCase() !== permitido) throw Error("Destinatário fora do teste.");
          const r = await new Resend(process.env.RESEND_API_KEY).emails.send(
            {
              from: m.remetente ?? process.env.EMAIL_FROM!,
              to: e.email,
              subject: m.assunto,
              ...montarEnvelope(m.assunto.replace(/^Amigo secreto de /, ""), m.link),
            },
            { idempotencyKey: e.id },
          );
          if (!r.data) throw Error();
          ref = r.data.id;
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
    }),
  );
  if (rows.length || incertas.rowCount) {
    await pool.query("update evento set atualizado_em=now() where id=$1", [evento]);
  }
}
