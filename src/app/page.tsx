import InicioClient from "./_components/InicioClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const nodeEnv = process.env["NODE_ENV"];
  const mostrarLoginLocal = nodeEnv === "development" || nodeEnv === "test";

  return <InicioClient mostrarLoginLocal={mostrarLoginLocal} />;
}
