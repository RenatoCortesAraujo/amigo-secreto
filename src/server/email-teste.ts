import { headers } from "next/headers";
import { auth, local, organizador } from "./base";

export async function destinatarioAutorizado() {
  const email = (
    process.env.EMAIL_TEST_RECIPIENT || process.env.RESEND_TEST_RECIPIENT
  )
    ?.trim()
    .toLowerCase();
  if (!email || process.env.VERCEL_ENV === "preview") return null;
  if (local) {
    const perfil = await organizador().catch(() => null);
    return perfil?.id === "local:ana" ? email : null;
  }
  const sessao = await auth.api.getSession({ headers: await headers() });
  return sessao?.user.email.toLowerCase() === email ? email : null;
}
