import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { betterAuth } from "better-auth";
import { cookies, headers } from "next/headers";
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 8,
});
export const db = drizzle(pool);
import { local } from "./ambiente";
export { local };
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
export const auth = betterAuth({
  database: pool,
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : {},
});
export class Falha extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function organizador() {
  const perfil = local && (await cookies()).get("perfil-local")?.value;
  if (perfil === "ana" || perfil === "rui")
    return { id: "local:" + perfil, nome: perfil === "ana" ? "Ana" : "Rui" };
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) throw new Falha("Entre para organizar seu evento.", 401);
  return { id: sessao.user.id, nome: sessao.user.name };
}
export async function dono() {
  return (await organizador()).id;
}
export function resposta(valor: unknown, status = 200) {
  return Response.json(valor, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function erro(e: unknown) {
  return e instanceof Falha || e instanceof TypeError
    ? resposta({ erro: e.message }, e instanceof Falha ? e.status : 400)
    : resposta({ erro: "Não foi possível concluir a operação." }, 500);
}
export async function corpo(req: Request) {
  if (
    req.headers.get("origin") &&
    req.headers.get("origin") !== new URL(process.env.BETTER_AUTH_URL!).origin
  )
    throw new Falha("Origem inválida.", 403);
  if (!req.headers.get("content-type")?.includes("application/json"))
    throw new Falha("Envie dados JSON.");
  return req.json();
}
