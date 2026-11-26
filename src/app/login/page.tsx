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
  searchParams: Promise<{ next?: string }>;
}) {
  const nodeEnv = process.env["NODE_ENV"];
  const mostrarLoginLocal = nodeEnv === "development" || nodeEnv === "test";
  const { next } = await searchParams;

  return (
    <LoginClient
      mostrarLoginLocal={mostrarLoginLocal}
      destinoPosLogin={sanitizarDestino(next)}
    />
  );
}
