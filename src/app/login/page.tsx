import LoginClient from "../_components/LoginClient";

export const dynamic = "force-dynamic";

function sanitizarDestino(destino?: string): string {
  if (!destino || !destino.startsWith("/") || destino.startsWith("//")) {
    return "/eventos";
  }
  return destino;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; modo?: string }>;
}) {
  const nodeEnv = process.env["NODE_ENV"];
  const mostrarLoginLocal = nodeEnv === "development" || nodeEnv === "test";
  const googleConfigurado = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim() &&
      process.env.BETTER_AUTH_URL?.trim() &&
      process.env.BETTER_AUTH_SECRET?.trim(),
  );
  const { next, modo } = await searchParams;

  return (
    <LoginClient
      key={modo === "cadastro" ? "cadastro" : "login"}
      mostrarLoginLocal={mostrarLoginLocal}
      googleConfigurado={googleConfigurado}
      destinoPosLogin={sanitizarDestino(next)}
      cadastroInicial={modo === "cadastro"}
    />
  );
}
