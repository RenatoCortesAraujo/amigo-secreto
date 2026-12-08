import { createHash, randomBytes, createCipheriv } from "node:crypto";
import type { PoolClient } from "pg";
import { pool, local, Falha } from "./base";
import {
  abrirConvite,
  chaveEntrega,
  configurarEmailJS,
  enviarEmailJS,
  falhaSegura,
  mensagensErro,
} from "./emailjs";

export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
const esperar = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function configurar() {
  try {
    chaveEntrega();
    if (!local) configurarEmailJS();
  } catch (erro) {
    const falha = falhaSegura(erro);
    throw new Falha(mensagensErro[falha.codigo], 503);
  }
}

export async function pendente(
  c: PoolClient,
  sorteio: string,
  doador: string,
  email: string,
  nome: string,
  inicial: boolean,
) {
  configurar();
  const token = randomBytes(32).toString("base64url");
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", chaveEntrega(), iv);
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
  configurar();
  const reserva = randomBytes(16).toString("hex");
  // Lease persistido evita prender conex�es � espera de locks de sess�o.
  const lease = await pool.query(
    "update transporte_email set reserva=$1,ate=now()+interval '90 seconds' where id=1 and (ate is null or ate<now()) returning id",
    [reserva],
  );
  if (!lease.rowCount) return;
  const limite = Date.now() + 42_000;
  let alterou = false;
  try {
    const incertas = await pool.query(
      `update entrega e set estado='verificar',ate=null from sorteio s where s.id=e.sorteio and s.evento=$1 and estado <> 'verificar' and not revogada and conteudo is not null and (ate is null or ate<now()) and (erro_etapa='provedor_em_andamento' or primeira < now()-interval '23 hours')`,
      [evento],
    );
    alterou = !!incertas.rowCount;
    const { rows } = await pool.query(
      `update entrega set reserva=$2,ate=now()+interval '3 minutes' where id in
      (select e.id from entrega e join sorteio s on s.id=e.sorteio where s.evento=$1 and not revogada and estado in ('pendente','falha') and (ate is null or ate<now()) order by e.id limit 12 for update of e skip locked) returning *`,
      [evento, reserva],
    );
    for (const e of rows) {
      if (Date.now() > limite - 10_000) break;
      let aceito = false;
      try {
        const mensagem = abrirConvite(e.conteudo);
        if (local) {
          if (process.env.LOCAL_MAIL_FAIL === "true") throw Error();
          await pool.query(
            "insert into caixa values($1,$2,$3,$4) on conflict do nothing",
            [e.id, mensagem.assunto, e.email, mensagem.link],
          );
        } else {
          // A pr�xima janela persiste entre invoca��es e eventos diferentes.
          const janela = await pool.query(
            "select greatest(0,extract(epoch from (proximo-now()))*1000)::int as ms from transporte_email where id=1 and reserva=$1 and ate>now()",
            [reserva],
          );
          if (!janela.rows.length) break;
          await esperar(janela.rows[0].ms);
          await pool.query(
            "update entrega set primeira=coalesce(primeira,now()),erro_codigo=null,erro_etapa='provedor_em_andamento' where id=$1 and reserva=$2",
            [e.id, reserva],
          );
          await enviarEmailJS(mensagem, e.email);
          aceito = true;
        }
        await pool.query(
          "update entrega set estado='aceito',conteudo=null,provedor=$3,ate=null,erro_codigo=null,erro_etapa=null where id=$1 and reserva=$2",
          [e.id, reserva, e.id],
        );
      } catch (erro) {
        const falha = falhaSegura(
          erro,
          aceito ? "persistencia" : "envelope",
          aceito,
        );
        const estado = falha.incerta ? "verificar" : "falha";
        await pool.query(
          "update entrega set estado=$3,ate=null,erro_codigo=$4,erro_etapa=$5 where id=$1 and reserva=$2",
          [e.id, reserva, estado, falha.codigo, falha.etapa],
        );
        console.error(
          JSON.stringify({
            tipo: "falha_email",
            evento,
            entrega: e.id,
            codigo: falha.codigo,
            etapa: falha.etapa,
            estado,
          }),
        );
      } finally {
        if (!local)
          await pool.query(
            "update transporte_email set proximo=now()+interval '1100 milliseconds' where id=1 and reserva=$1",
            [reserva],
          );
      }
      alterou = true;
    }
  } finally {
    await pool.query(
      "update entrega set ate=null,reserva=null where reserva=$1 and erro_etapa is distinct from 'provedor_em_andamento'",
      [reserva],
    );
    await pool.query(
      "update transporte_email set ate=null,reserva=null where id=1 and reserva=$1",
      [reserva],
    );
    if (alterou)
      await pool.query("update evento set atualizado_em=now() where id=$1", [
        evento,
      ]);
  }
}
